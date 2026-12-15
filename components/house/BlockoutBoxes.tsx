import { blockoutBoxes } from "./boxes";

// The placeholder house: one mesh per box from boxes.ts. `meshBasicMaterial`
// does not calculate light, the same choice as the final baked house (ADR-0004).
export default function BlockoutBoxes() {
  return (
    <group>
      {blockoutBoxes().map((box) => (
        <mesh key={box.id} position={box.position}>
          <boxGeometry args={box.size} />
          <meshBasicMaterial color={box.color} />
        </mesh>
      ))}
    </group>
  );
}
