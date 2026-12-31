import { PeopleDirectory } from "../shared/PeopleDirectory";

export const AdminDataPanel = ({ admins, onOpenAdmin, onEditAdmin }) => (
  <PeopleDirectory title="Admins" subtitle="Admins and superadmins currently in the system." users={admins} onOpen={onOpenAdmin} onEdit={onEditAdmin} emptyText="No admins found." />
);

