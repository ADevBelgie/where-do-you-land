import { TAGS, tagKey } from '../lib/provenance.js'

export function ProvenanceChip({ tag }) {
  const key = tagKey(tag)
  return <span className={`tag-chip tag-chip--${key}`}>{TAGS[tag]?.label ?? tag}</span>
}
