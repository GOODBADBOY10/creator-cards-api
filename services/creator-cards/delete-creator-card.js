const validator = require('@app-core/validator');
const { throwAppError, ERROR_CODE } = require('@app-core/errors');
const { appLogger } = require('@app-core/logger');
const CreatorCard = require('@app/repository/creator-cards');
const { CreatorCardMessages } = require('@app/messages');
const { serializeCreatorCard } = require('@app/services/utils/serialize-creator-card');

const spec = `root { // Delete Creator Card payload
  slug string<trim|minLength:1>
  creator_reference string<length:20>
}`;

const parsedSpec = validator.parse(spec);

async function deleteCreatorCard(serviceData) {
  const data = validator.validate(serviceData, parsedSpec);
  let response;

  try {
    const card = await CreatorCard.findOne({
      query: { slug: data.slug, deleted: null },
    });

    if (!card) {
      throwAppError(CreatorCardMessages.CARD_NOT_FOUND, ERROR_CODE.NF01);
    }

    const deletedAt = Date.now();
    // Free up the original slug for reuse by mangling the persisted value,
    // while the response below still reflects the original slug.
    const mangledSlug = `${card.slug}&del:${deletedAt}`;

    await CreatorCard.updateOne({
      query: { _id: card._id },
      updateValues: { deleted: deletedAt, slug: mangledSlug },
    });

    response = serializeCreatorCard({ ...card, deleted: deletedAt });
  } catch (error) {
    if (!error.isApplicationError) {
      appLogger.errorX(error, 'delete-creator-card-error');
    }
    throw error;
  }

  return response;
}

module.exports = deleteCreatorCard;
