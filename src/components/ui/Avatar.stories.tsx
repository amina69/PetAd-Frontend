import type { Meta, StoryObj } from "@storybook/react-vite";
import { Avatar } from "./Avatar";

const meta = {
  title: "Primitives/Avatar",
  component: Avatar,
  args: { name: "Ada Lovelace" },
} satisfies Meta<typeof Avatar>;

export default meta;
type Story = StoryObj<typeof meta>;

export const WithPortrait: Story = {
  args: { src: "https://placedog.net/160/160?id=12" },
};

export const InitialsFallback: Story = {};

/**
 * The portrait 404s. The frame carries the size, so the initials land in the
 * same box and nothing around the avatar moves.
 */
export const BrokenPortrait: Story = {
  args: { src: "/this-portrait-does-not-exist.jpg" },
};

export const SizeScale: Story = {
  render: (args) => (
    <div className="flex items-end gap-3">
      <Avatar {...args} size="xs" />
      <Avatar {...args} size="sm" />
      <Avatar {...args} size="md" />
      <Avatar {...args} size="lg" />
      <Avatar {...args} size="xl" />
    </div>
  ),
};

/** A broken portrait at every size: the row keeps its rhythm regardless. */
export const BrokenAtEverySize: Story = {
  args: { src: "/missing.jpg" },
  render: (args) => (
    <div className="flex items-end gap-3">
      <Avatar {...args} size="xs" />
      <Avatar {...args} size="sm" />
      <Avatar {...args} size="md" />
      <Avatar {...args} size="lg" />
      <Avatar {...args} size="xl" />
    </div>
  ),
};

export const Mononym: Story = {
  args: { name: "Simba" },
};
