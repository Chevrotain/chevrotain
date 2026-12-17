// Repetition recovery keys store the occurrence index in the low bits.
const BITS_FOR_OCCURRENCE_IDX = 8;
export const MAX_METHOD_IDX = (1 << BITS_FOR_OCCURRENCE_IDX) - 1;

export const MANY_IDX = 3 << BITS_FOR_OCCURRENCE_IDX;
export const AT_LEAST_ONE_IDX = 4 << BITS_FOR_OCCURRENCE_IDX;
export const MANY_SEP_IDX = 5 << BITS_FOR_OCCURRENCE_IDX;
export const AT_LEAST_ONE_SEP_IDX = 6 << BITS_FOR_OCCURRENCE_IDX;
