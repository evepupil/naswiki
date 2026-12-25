export interface OutputGateIssue {
  readonly severity: "error" | "warning";
  readonly path: string;
  readonly rule: string;
  readonly message: string;
}
