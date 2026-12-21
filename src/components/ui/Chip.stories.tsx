import { useState } from "react";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { Tag } from "lucide-react";
import { Chip } from "./Chip";

const meta = {
  title: "Primitives/Chip",
  component: Chip,
  args: { children: "Puppies" },
} satisfies Meta<typeof Chip>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Static: Story = {};

export const Removable: Story = {
  args: { onRemove: () => {}, removeLabel: "Remove the puppies filter" },
};

export const WithIcon: Story = {
  args: { icon: <Tag className="h-3 w-3" aria-hidden="true" /> },
};

export const AllTones: Story = {
  render: () => (
    <div className="flex flex-wrap gap-3">
      <Chip tone="gray">Any age</Chip>
      <Chip tone="blue">Dogs</Chip>
      <Chip tone="teal">Vaccinated</Chip>
      <Chip tone="green">Available</Chip>
      <Chip tone="amber">Reserved</Chip>
      <Chip tone="red">Urgent</Chip>
    </div>
  ),
};

function FilterRow() {
  const [filters, setFilters] = useState(["Dogs", "Under 2 years", "Vaccinated", "Lagos"]);

  return (
    <div className="flex flex-wrap items-center gap-2">
      {filters.map((filter) => (
        <Chip
          key={filter}
          tone="blue"
          onRemove={() => setFilters((current) => current.filter((item) => item !== filter))}
          removeLabel={`Remove the ${filter} filter`}
        >
          {filter}
        </Chip>
      ))}
      {filters.length === 0 ? <span className="text-sm text-gray-500">No filters applied.</span> : null}
    </div>
  );
}

/** Each remove control is named after the filter it clears, not just "Remove". */
export const AsRemovableFilters: Story = {
  render: () => <FilterRow />,
};
