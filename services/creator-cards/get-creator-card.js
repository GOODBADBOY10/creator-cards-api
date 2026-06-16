const validator = require('@app-core/validator');
const { throwAppError, ERROR_CODE } = require('@app-core/errors');
const { appLogger } = require('@app-core/logger');
const CreatorCard = require('@app/repository/creator-cards');
const { CreatorCardMessages } = require('@app/messages');
const { serializeCreatorCardForRetrieval } = require('@app/services/utils/serialize-creator-card');

const spec = `root { // Public Creator Card retrieval payload
  slug string<trim|minLength:1>
  access_code? string
}`;

const parsedSpec = validator.parse(spec);

async function getCreatorCard(serviceData) {
  const data = validator.validate(serviceData, parsedSpec);
  let response;

  try {
    const card = await CreatorCard.findOne({
      query: { slug: data.slug, deleted: null },
    });

    // Rule 1: card does not exist
    if (!card) {
      throwAppError(CreatorCardMessages.CARD_NOT_FOUND, ERROR_CODE.NF01);
    }

    // Rule 2: card exists but is a draft - not publicly retrievable
    if (card.status === 'draft') {
      throwAppError(CreatorCardMessages.CARD_NOT_FOUND, ERROR_CODE.NF02);
    }

    if (card.access_type === 'private') {
      const suppliedAccessCode = data.access_code;

      // Rule 3: private card, no access_code supplied
      if (!suppliedAccessCode) {
        throwAppError(CreatorCardMessages.PRIVATE_CARD_ACCESS_CODE_REQUIRED, ERROR_CODE.AC03);
      }

      // Rule 4: private card, access_code does not match
      if (suppliedAccessCode !== card.access_code) {
        throwAppError(CreatorCardMessages.PRIVATE_CARD_INVALID_ACCESS_CODE, ERROR_CODE.AC04);
      }
    }

    // Rule 5: success
    response = serializeCreatorCardForRetrieval(card);
  } catch (error) {
    if (!error.isApplicationError) {
      appLogger.errorX(error, 'get-creator-card-error');
    }
    throw error;
  }

  return response;
}

module.exports = getCreatorCard;
