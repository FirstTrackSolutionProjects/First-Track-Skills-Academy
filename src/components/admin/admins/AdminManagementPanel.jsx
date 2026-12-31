import { PeopleDirectory } from "../shared/PeopleDirectory";

export const AdminDataPanel = ({ admins, onOpenAdmin }) => (
  <PeopleDirectory title="Admins" subtitle="Admins and superadmins currently in the system." users={admins} onOpen={onOpenAdmin} emptyText="No admins found." />
);

