const demoDeploymentEnvironments = new Set(["staging", "portfolio-demo"]);

export function isDemoDeployment(environment: string | undefined): boolean {
  return environment !== undefined && demoDeploymentEnvironments.has(environment);
}
