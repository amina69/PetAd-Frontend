import type { Meta, StoryObj } from "@storybook/react-vite";
import { CheckCircle2 } from "lucide-react";
import { Badge } from "./Badge";

const meta = {
  title: "Primitives/Badge",
  component: Badge,
  args: { tone: "green", children: "Approved" },
} satisfies Meta<typeof Badge>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const AllTones: Story = {
  render: () => (
    <div className="flex flex-wrap gap-3">
      <Badge tone="gray">Draft</Badge>
      <Badge tone="blue">In review</Badge>
      <Badge tone="teal">Scheduled</Badge>
      <Badge tone="green">Approved</Badge>
      <Badge tone="amber">Pending</Badge>
      <Badge tone="red">Rejected</Badge>
    </div>
  ),
};

export const WithIcon: Story = {
  args: { icon: <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" /> },
};

export const Pulsing: Story = {
  args: { tone: "amber", children: "Action needed", pulse: true },
};
