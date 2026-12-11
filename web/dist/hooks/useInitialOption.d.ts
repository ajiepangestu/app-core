import { type Dispatch, type SetStateAction } from 'react';
/**
 * Keeps a select value in sync with an asynchronously resolved initial option.
 * The resolved option is applied once, so later user selections are not overwritten.
 */
export declare function useInitialOption<Option>(resolvedOption: Option | null | undefined): [Option | null, Dispatch<SetStateAction<Option | null>>];
