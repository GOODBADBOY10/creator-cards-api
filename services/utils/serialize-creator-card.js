/**
 * Serializes a raw CreatorCard database record into the front-facing API shape.
 * Maps _id -> id and never leaks internal-only fields.
 * @param {Object} record - Raw mongoose/lean CreatorCard document
 * @returns {Object}
 */
function serializeCreatorCard(record) {
  return {
    id: record._id,
    title: record.title,
    description: record.description ?? null,
    slug: record.slug,
    creator_reference: record.creator_reference,
    links: record.links || [],
    service_rates: record.service_rates ?? null,
    status: record.status,
    access_type: record.access_type || 'public',
    access_code: record.access_code ?? null,
    created: record.created,
    updated: record.updated,
    deleted: record.deleted ?? null,
  };
}

/**
 * Serializes a CreatorCard record for the public retrieval endpoint.
 * Omits access_code entirely.
 * @param {Object} record - Raw mongoose/lean CreatorCard document
 * @returns {Object}
 */
function serializeCreatorCardForRetrieval(record) {
  const serialized = serializeCreatorCard(record);
  delete serialized.access_code;

  return serialized;
}

module.exports = {
  serializeCreatorCard,
  serializeCreatorCardForRetrieval,
};
