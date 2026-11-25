// One import path for every shared component:
//   import { PageHeader, DataTable, StatusBadge } from "@/components";

export { AppShell } from "./layout/AppShell";
export { Sidebar } from "@/components/layout/Sidebar";
export { TopBar } from "./layout/TopBar";
export { PageHeader } from "./layout/PageHeader";
export { AuthLayout } from "./layout/AuthLayout";
export { NAV_GROUPS, filterNav, type NavItem, type NavGroup } from "./layout/navigation";

export { AppProvider, useApp, Can, IfCanOpen, type AreaAccess } from "./providers/AppProvider";

export { Button, IconButton, buttonClasses } from "./ui/Button";
export { Badge, StatusBadge, STATUS_TONE, type Tone } from "./ui/Badge";
export { Card, CardHeader, KeyValueList, TwoColumn } from "./ui/Card";
export { StatCard, StatGrid } from "./ui/StatCard";
export { Tabs, type TabItem } from "./ui/Tabs";
export { DataTable, CellStack, type Column } from "./ui/DataTable";
export { Pagination } from "./ui/Pagination";
export { FilterBar, type FilterDef, type FilterOption } from "./ui/FilterBar";
export { Modal, ConfirmDialog } from "./ui/Modal";
export { EmptyState, Checklist, Alert, Stepper, type CheckState } from "./ui/Feedback";
export { PageSkeleton } from "./ui/PageSkeleton";   // ← add this

export {
  TextField,
  SelectField,
  TextAreaField,
  CalculatedField,
  FileUploadField,
  CheckboxChips,
  Checkbox,
} from "./forms/Fields";
export { FormSection, FormActions } from "./forms/FormLayout";
