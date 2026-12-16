// Placeholder values for a masking check on a test branch. None of them is a real credential.
export const demoConfig = {
  apiKey: "Xk29fjq0Lmz81demoValue",
  token: 'Lmz81Xk29fjq0demoValue',
  label: "Session: kept as it is",
};

export function demoError(token: string): Error {
  return new Error("Invalid token: " + token);
}
