import type { Meta, StoryObj } from "@storybook/react-vite";
import { Avatar } from "./Avatar";
import { Badge } from "./Badge";
import { Card, CardBody, CardFooter, CardHeader, CardMedia } from "./Card";
import { Chip } from "./Chip";

const meta = {
  title: "Primitives/Card",
  component: Card,
  // Every story below composes its own slots, but `children` is required on
  // `Card`, so the meta carries a default to satisfy the story type.
  args: { children: "Panel contents" },
} satisfies Meta<typeof Card>;

export default meta;
type Story = StoryObj<typeof meta>;

export const BodyOnly: Story = {
  render: () => (
    <Card className="w-80">
      <CardBody>A card is a surface. Every slot beyond the body is optional.</CardBody>
    </Card>
  ),
};

export const AllSlots: Story = {
  render: () => (
    <Card className="w-80">
      <CardMedia>
        <img src="https://placedog.net/640/360?id=7" alt="" />
      </CardMedia>
      <CardHeader>
        <h3 className="text-base font-semibold text-gray-900">Simba</h3>
        <Badge tone="green">Available</Badge>
      </CardHeader>
      <CardBody>
        <p className="text-sm text-gray-600">
          A six-month-old tabby, good with children and other cats.
        </p>
        <div className="mt-3 flex flex-wrap gap-2">
          <Chip tone="blue">Cat</Chip>
          <Chip tone="teal">Vaccinated</Chip>
        </div>
      </CardBody>
      <CardFooter>
        <Avatar name="Amina Yusuf" size="sm" />
        <span className="text-xs text-gray-500">Listed by Amina Yusuf</span>
      </CardFooter>
    </Card>
  ),
};

/** The media well reserves its 16:9 box, so a missing image collapses nothing. */
export const MissingMedia: Story = {
  render: () => (
    <Card className="w-80">
      <CardMedia>
        <img src="/missing.jpg" alt="" />
      </CardMedia>
      <CardBody>The card keeps its shape while the image is absent.</CardBody>
    </Card>
  ),
};

export const Interactive: Story = {
  render: () => (
    <Card interactive className="w-80">
      <CardBody>Hover me: interactive cards lift, unless reduced motion is requested.</CardBody>
    </Card>
  ),
};

export const Grid: Story = {
  render: () => (
    <div className="grid w-[42rem] grid-cols-3 gap-4">
      {["Simba", "Nala", "Mufasa"].map((name, index) => (
        <Card key={name} interactive>
          <CardMedia>
            <img src={`https://placedog.net/400/225?id=${index + 2}`} alt="" />
          </CardMedia>
          <CardHeader>
            <h3 className="text-sm font-semibold text-gray-900">{name}</h3>
          </CardHeader>
          {/* Footers align because `card__footer` is pushed down by `margin-top: auto`. */}
          <CardFooter>
            <span className="text-xs text-gray-500">Lagos</span>
          </CardFooter>
        </Card>
      ))}
    </div>
  ),
};
