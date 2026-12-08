import type { RbacPolicyConfig } from '@ajiepangestu/web-core/rbac';
interface Props {
    config: RbacPolicyConfig;
    title?: string;
}
declare const RbacManagementView: import("svelte").Component<Props, {}, "">;
type RbacManagementView = ReturnType<typeof RbacManagementView>;
export default RbacManagementView;
