import { ToolWorkbenchTabs, type ActiveWorkbenchTool, type ToolWorkbenchTabsProps } from "../shared/ToolWorkbenchTabs";

export type { ActiveWorkbenchTool };

export type WorkbenchSwitcherBarProps = ToolWorkbenchTabsProps;

export function WorkbenchSwitcherBar(props: WorkbenchSwitcherBarProps) {
  return <ToolWorkbenchTabs {...props} />;
}
