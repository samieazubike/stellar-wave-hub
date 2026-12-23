export class FreighterMissingError extends Error {
  constructor() {
    super("Freighter wallet not found.");
    this.name = "FreighterMissingError";
  }
}

export function isFreighterMissingError(
  error: unknown,
): error is FreighterMissingError {
  return error instanceof FreighterMissingError;
}
