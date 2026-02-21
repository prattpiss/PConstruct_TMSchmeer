/** Compound key: datasetId::columnId */
export type VariableKey = string;

export function makeVarKey(datasetId: string, columnId: string): VariableKey {
  return `${datasetId}::${columnId}`;
}

export function parseVarKey(key: VariableKey): { datasetId: string; columnId: string } {
  const idx = key.indexOf('::');
  return { datasetId: key.slice(0, idx), columnId: key.slice(idx + 2) };
}
