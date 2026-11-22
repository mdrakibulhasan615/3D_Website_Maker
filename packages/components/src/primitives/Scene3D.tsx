import { lazy, Suspense } from "react";
import { z } from "zod";
import { defineComponent } from "../registry";

// Three.js is large: load it only when a Scene3D is actually on the page.
const SceneView = lazy(() => import("../scene3d/SceneView"));

const propsSchema = z.object({
  shape: z.enum(["torusKnot", "sphere", "torus", "box", "icosahedron", "model"]).default("torusKnot"),
  /** GLTF/GLB file URL, used when shape is "model". */
  modelUrl: z.string().default(""),
  color: z.string().default("#6366f1"),
  finish: z.enum(["matte", "glossy", "metal"]).default("glossy"),
  lighting: z.enum(["studio", "soft", "dramatic"]).default("studio"),
  autoRotate: z.boolean().default(true),
  /** Let visitors drag to rotate (published site only; in the editor, dragging moves the block). */
  orbit: z.boolean().default(true),
});
export type Scene3DProps = z.infer<typeof propsSchema>;

// shortcut: one WebGL canvas per block (browsers cap at ~16 per page); move to a shared canvas + drei <View> when pages need many scenes.
export const Scene3D = defineComponent({
  type: "Scene3D",
  label: "3D Scene",
  category: "3D",
  description: "A 3D shape or GLTF model with lighting and auto-rotate.",
  propsSchema,
  defaultStyles: { base: { width: "100%", height: 320 }, md: { height: 480 } },
  acceptsChildren: false,
  insertable: true,
  runtimeDeps: ["three"],
  inspector: [
    {
      prop: "shape",
      label: "Shape",
      control: "select",
      options: [
        { value: "torusKnot", label: "Torus knot" },
        { value: "sphere", label: "Sphere" },
        { value: "torus", label: "Torus" },
        { value: "box", label: "Box" },
        { value: "icosahedron", label: "Icosahedron" },
        { value: "model", label: "3D model (GLTF URL)" },
      ],
    },
    { prop: "modelUrl", label: "Model URL (.glb/.gltf)", control: "url", visibleWhen: { prop: "shape", equals: "model" } },
    { prop: "color", label: "Color", control: "text" },
    {
      prop: "finish",
      label: "Finish",
      control: "select",
      options: [
        { value: "matte", label: "Matte" },
        { value: "glossy", label: "Glossy" },
        { value: "metal", label: "Metal" },
      ],
    },
    {
      prop: "lighting",
      label: "Lighting",
      control: "select",
      options: [
        { value: "studio", label: "Studio" },
        { value: "soft", label: "Soft" },
        { value: "dramatic", label: "Dramatic" },
      ],
    },
    { prop: "autoRotate", label: "Auto-rotate", control: "toggle" },
    { prop: "orbit", label: "Drag to rotate (live site)", control: "toggle" },
  ],
  Render: ({ props, rootProps }) => (
    <div {...rootProps}>
      <Suspense fallback={null}>
        {/* data-node-id is only set in the editor, where dragging must move the block instead. */}
        <SceneView {...props} interactive={!rootProps["data-node-id"]} />
      </Suspense>
    </div>
  ),
});
