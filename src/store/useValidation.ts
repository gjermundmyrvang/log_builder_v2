import { useMemo } from 'react';
import { resolveLogs } from '../lib/geometry';
import { useProject } from './useProject';

/** Resolved geometry for the project. With includeDraft, the log being drafted is appended for previews. */
export function useValidation(includeDraft = false) {
  const material = useProject((s) => s.material);
  const parameters = useProject((s) => s.parameters);
  const logs = useProject((s) => s.logs);
  const draft = useProject((s) => s.draft);
  return useMemo(
    () => resolveLogs({ material, parameters, logs: includeDraft && draft ? [...logs, draft] : logs }),
    [material, parameters, logs, draft, includeDraft],
  );
}
