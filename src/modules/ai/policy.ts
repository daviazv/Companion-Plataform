export const planIds = ['free','plus','premium','ultimate'] as const;
export function modelAllowed(model: {enabled:boolean; plans:readonly string[]}, plan:string) {
  return model.enabled && model.plans.includes(plan);
}
