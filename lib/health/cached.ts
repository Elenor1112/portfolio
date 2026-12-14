import { cache } from 'react';
import { getHealth } from './read';

/** One health read per render, however many components ask for it. */
export const getHealthCached = cache(getHealth);
