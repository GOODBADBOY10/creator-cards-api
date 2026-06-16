const validator = require('@app-core/validator');
const { throwAppError, ERROR_CODE } = require('@app-core/errors');
const { appLogger } = require('@app-core/logger');
const CreatorCard = require('@app/repository/creator-cards');
const { CreatorCardMessages } = require('@app/messages');
const { isValidSlugFormat, slugifyTitle, generateSlugSuffix } = require('@app/services/utils/slug');
const { isValidAccessCode, isValidLinkUrl } = require('@app/services/utils/manual-validators');
const { serializeCreatorCard } = require('@app/services/utils/serialize-creator-card');

const spec = `root { // Create Creator Card payload
  title string<trim|lengthBetween:3,100>
  description? string<maxLength:500>
  slug? string<lengthBetween:5,50>
  creator_reference string<length:20>
  links[]? {
    title string<lengthBetween:1,100>
    url string<maxLength:200>
  }
  service_rates? {
    currency string(NGN|USD|GBP|GHS)
    rates[] {
      name string<lengthBetween:3,100>
      description? string<maxLength:250>
      amount number<min:1>
    }
  }
  status string(draft|published)
  access_type? string(public|private)
  access_code? string<length:6>
}`;

const parsedSpec = validator.parse(spec);

const SLUG_SUFFIX_LENGTH_THRESHOLD = 5;

/**
 * Validates fields that the VSL spec cannot express.
 * @param {Object} data - Already VSL-validated payload
 */
function runManualValidations(data) {
  if (typeof data.slug !== 'undefined' && !isValidSlugFormat(data.slug)) {
    throwAppError(CreatorCardMessages.INVALID_SLUG_FORMAT, ERROR_CODE.VALIDATIONERR);
  }

  if (Array.isArray(data.links)) {
    data.links.forEach((link) => {
      if (!isValidLinkUrl(link.url)) {
        throwAppError(CreatorCardMessages.INVALID_LINK_URL, ERROR_CODE.VALIDATIONERR);
      }
    });
  }

  if (data.service_rates) {
    data.service_rates.rates.forEach((rate) => {
      if (!Number.isInteger(rate.amount) || rate.amount < 1) {
        throwAppError(
          'service_rates.rates.amount must be a positive integer (no decimals, no zero)',
          ERROR_CODE.VALIDATIONERR
        );
      }
    });
  }

  if (
    typeof data.access_code !== 'undefined' &&
    data.access_code !== null &&
    !isValidAccessCode(data.access_code)
  ) {
    throwAppError(CreatorCardMessages.INVALID_ACCESS_CODE_FORMAT, ERROR_CODE.VALIDATIONERR);
  }
}

/**
 * Validates the conditional access_code <-> access_type business rules (AC01, AC05).
 * @param {Object} data - Already VSL-validated payload
 * @returns {String} resolved access_type
 */
function validateAccessRules(data) {
  const accessType = data.access_type || 'public';
  const hasAccessCode = typeof data.access_code !== 'undefined' && data.access_code !== null;

  if (accessType === 'private' && !hasAccessCode) {
    throwAppError(CreatorCardMessages.ACCESS_CODE_REQUIRED, ERROR_CODE.AC01);
  }

  if (accessType === 'public' && hasAccessCode) {
    throwAppError(CreatorCardMessages.ACCESS_CODE_NOT_ALLOWED, ERROR_CODE.AC05);
  }

  return accessType;
}

/**
 * Checks if a slug is already taken by another (non-deleted) card.
 * @param {String} slug
 * @returns {Promise<Boolean>}
 */
async function isSlugTaken(slug) {
  const existing = await CreatorCard.findOne({
    query: { slug, deleted: null },
  });

  return !!existing;
}

/**
 * Resolves the slug to persist - either the client-provided slug (after uniqueness check)
 * or an auto-generated one derived from the title.
 * @param {Object} data - Already VSL-validated payload
 * @returns {Promise<String>}
 */
async function resolveSlug(data) {
  let resolvedSlug;

  if (typeof data.slug !== 'undefined') {
    const taken = await isSlugTaken(data.slug);

    if (taken) {
      throwAppError(CreatorCardMessages.SLUG_ALREADY_TAKEN, ERROR_CODE.SL02);
    }

    resolvedSlug = data.slug;
  } else {
    const baseSlug = slugifyTitle(data.title);
    const baseIsLongEnough = baseSlug.length >= SLUG_SUFFIX_LENGTH_THRESHOLD;
    const baseTaken = baseIsLongEnough ? await isSlugTaken(baseSlug) : true;

    if (!baseTaken) {
      resolvedSlug = baseSlug;
    } else {
      resolvedSlug = `${baseSlug}-${generateSlugSuffix()}`;

      // Extremely unlikely, but guard against a collision on the suffixed slug too.
      let candidateIsTaken = await isSlugTaken(resolvedSlug);
      /* eslint-disable-next-line no-await-in-loop */
      while (candidateIsTaken) {
        resolvedSlug = `${baseSlug}-${generateSlugSuffix()}`;
        /* eslint-disable-next-line no-await-in-loop */
        candidateIsTaken = await isSlugTaken(resolvedSlug);
      }
    }
  }

  return resolvedSlug;
}

async function createCreatorCard(serviceData, options = {}) {
  const data = validator.validate(serviceData, parsedSpec);
  let response;

  runManualValidations(data);
  const accessType = validateAccessRules(data);

  try {
    const slug = await resolveSlug(data);

    const cardData = {
      title: data.title,
      description: typeof data.description !== 'undefined' ? data.description : null,
      slug,
      creator_reference: data.creator_reference,
      links: data.links || [],
      service_rates: data.service_rates || null,
      status: data.status,
      access_type: accessType,
      access_code: typeof data.access_code !== 'undefined' ? data.access_code : null,
      deleted: null,
    };

    const createdCard = await CreatorCard.create(cardData, { session: options.session });

    response = serializeCreatorCard(createdCard);
  } catch (error) {
    if (!error.isApplicationError) {
      appLogger.errorX(error, 'create-creator-card-error');
    }
    throw error;
  }

  return response;
}

module.exports = createCreatorCard;
