import { useRef, useMemo } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { Environment } from "@react-three/drei";
import * as THREE from "three";

type NyxState = "idle" | "walking" | "typing" | "singing" | "thinking" | "vibing" | "dancing" | "waving" | "sleeping";

interface NyxModelProps {
  state: NyxState;
  direction: number; // -1 left, 1 right
}

function NyxBody({ state, direction }: NyxModelProps) {
  const groupRef = useRef<THREE.Group>(null);
  const headRef = useRef<THREE.Mesh>(null);
  const hairRef = useRef<THREE.Group>(null);
  const leftArmRef = useRef<THREE.Mesh>(null);
  const rightArmRef = useRef<THREE.Mesh>(null);
  const leftLegRef = useRef<THREE.Mesh>(null);
  const rightLegRef = useRef<THREE.Mesh>(null);
  const mouthRef = useRef<THREE.Mesh>(null);

  // Materials
  const skinMat = useMemo(() => new THREE.MeshStandardMaterial({ color: "#e8d5c4", roughness: 0.6 }), []);
  const hairBlack = useMemo(() => new THREE.MeshStandardMaterial({ color: "#0a0a0f", roughness: 0.3 }), []);
  const hairGreen = useMemo(() => new THREE.MeshStandardMaterial({ 
    color: "#2dd36f", emissive: "#2dd36f", emissiveIntensity: 0.3, roughness: 0.4 
  }), []);
  const hairPurple = useMemo(() => new THREE.MeshStandardMaterial({ 
    color: "#a855f7", emissive: "#a855f7", emissiveIntensity: 0.3, roughness: 0.4 
  }), []);
  const clothesMat = useMemo(() => new THREE.MeshStandardMaterial({ color: "#1a1a2e", roughness: 0.7 }), []);
  const bootsMat = useMemo(() => new THREE.MeshStandardMaterial({ color: "#111", roughness: 0.5 }), []);
  const eyeMat = useMemo(() => new THREE.MeshStandardMaterial({ color: "#2dd36f", emissive: "#2dd36f", emissiveIntensity: 0.8 }), []);
  const lipMat = useMemo(() => new THREE.MeshStandardMaterial({ color: "#3a0a3a", roughness: 0.4 }), []);
  const piercingMat = useMemo(() => new THREE.MeshStandardMaterial({ color: "#c0c0c0", metalness: 0.9, roughness: 0.1 }), []);
  const tattooMat = useMemo(() => new THREE.MeshStandardMaterial({ color: "#1a4a2a", emissive: "#2dd36f", emissiveIntensity: 0.1 }), []);

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime();
    if (!groupRef.current) return;

    // Face direction
    groupRef.current.scale.x = direction;

    // Head bob
    if (headRef.current) {
      headRef.current.rotation.z = state === "vibing" 
        ? Math.sin(t * 3) * 0.15 
        : state === "singing" 
        ? Math.sin(t * 2) * 0.1 
        : Math.sin(t * 0.8) * 0.03;
      headRef.current.position.y = 1.55 + Math.sin(t * (state === "vibing" ? 4 : 1.2)) * 0.02;
    }

    // Hair physics
    if (hairRef.current) {
      hairRef.current.rotation.z = Math.sin(t * 1.5 + 0.5) * 0.05;
      hairRef.current.children.forEach((strand, i) => {
        strand.rotation.z = Math.sin(t * 1.2 + i * 0.3) * 0.08;
      });
    }

    // Mouth for singing
    if (mouthRef.current) {
      if (state === "singing") {
        mouthRef.current.scale.y = 0.5 + Math.abs(Math.sin(t * 6)) * 1.5;
      } else if (state === "thinking") {
        mouthRef.current.scale.y = 0.3;
        mouthRef.current.scale.x = 0.5;
      } else {
        mouthRef.current.scale.y = 0.6;
        mouthRef.current.scale.x = 1;
      }
    }

    // Arm animations
    if (leftArmRef.current && rightArmRef.current) {
      if (state === "typing") {
        leftArmRef.current.rotation.x = -0.8 + Math.sin(t * 8) * 0.15;
        rightArmRef.current.rotation.x = -0.8 + Math.sin(t * 8 + Math.PI) * 0.15;
        leftArmRef.current.rotation.z = 0.2;
        rightArmRef.current.rotation.z = -0.2;
      } else if (state === "walking") {
        leftArmRef.current.rotation.x = Math.sin(t * 4) * 0.4;
        rightArmRef.current.rotation.x = Math.sin(t * 4 + Math.PI) * 0.4;
        leftArmRef.current.rotation.z = 0.1;
        rightArmRef.current.rotation.z = -0.1;
      } else if (state === "singing") {
        leftArmRef.current.rotation.x = -0.3 + Math.sin(t * 2) * 0.2;
        rightArmRef.current.rotation.x = -0.5 + Math.sin(t * 2 + 1) * 0.3;
        leftArmRef.current.rotation.z = 0.3 + Math.sin(t * 1.5) * 0.1;
        rightArmRef.current.rotation.z = -0.5;
      } else if (state === "vibing") {
        leftArmRef.current.rotation.x = Math.sin(t * 3) * 0.3;
        rightArmRef.current.rotation.x = Math.sin(t * 3 + 1) * 0.3;
        leftArmRef.current.rotation.z = 0.4;
        rightArmRef.current.rotation.z = -0.4;
      } else if (state === "dancing") {
        leftArmRef.current.rotation.x = -0.5 + Math.sin(t * 5) * 0.5;
        rightArmRef.current.rotation.x = -0.5 + Math.sin(t * 5 + 2) * 0.5;
        leftArmRef.current.rotation.z = 0.6 + Math.sin(t * 2.5) * 0.3;
        rightArmRef.current.rotation.z = -0.6 + Math.sin(t * 2.5 + 1) * 0.3;
      } else if (state === "waving") {
        leftArmRef.current.rotation.x = Math.sin(t * 0.5) * 0.05;
        rightArmRef.current.rotation.x = -1.2 + Math.sin(t * 6) * 0.3;
        leftArmRef.current.rotation.z = 0.1;
        rightArmRef.current.rotation.z = -0.8;
      } else if (state === "sleeping") {
        leftArmRef.current.rotation.x = 0.3;
        rightArmRef.current.rotation.x = 0.3;
        leftArmRef.current.rotation.z = 0.3;
        rightArmRef.current.rotation.z = -0.3;
      } else {
        leftArmRef.current.rotation.x = Math.sin(t * 0.5) * 0.05;
        rightArmRef.current.rotation.x = Math.sin(t * 0.5 + 1) * 0.05;
        leftArmRef.current.rotation.z = 0.1;
        rightArmRef.current.rotation.z = -0.1;
      }
    }

    // Leg animations
    if (leftLegRef.current && rightLegRef.current) {
      if (state === "walking") {
        leftLegRef.current.rotation.x = Math.sin(t * 4) * 0.5;
        rightLegRef.current.rotation.x = Math.sin(t * 4 + Math.PI) * 0.5;
      } else if (state === "vibing") {
        const bounce = Math.abs(Math.sin(t * 3)) * 0.1;
        leftLegRef.current.position.y = -0.5 + bounce;
        rightLegRef.current.position.y = -0.5 + bounce;
        leftLegRef.current.rotation.x = 0;
        rightLegRef.current.rotation.x = 0;
      } else if (state === "dancing") {
        leftLegRef.current.rotation.x = Math.sin(t * 5) * 0.4;
        rightLegRef.current.rotation.x = Math.sin(t * 5 + Math.PI) * 0.4;
        leftLegRef.current.position.y = -0.5 + Math.abs(Math.sin(t * 5)) * 0.12;
        rightLegRef.current.position.y = -0.5 + Math.abs(Math.sin(t * 5 + Math.PI)) * 0.12;
      } else if (state === "sleeping") {
        // Slight sway
        leftLegRef.current.rotation.x = 0.1;
        rightLegRef.current.rotation.x = 0.1;
        leftLegRef.current.position.y = -0.5;
        rightLegRef.current.position.y = -0.5;
      } else {
        leftLegRef.current.rotation.x = 0;
        rightLegRef.current.rotation.x = 0;
        leftLegRef.current.position.y = -0.5;
        rightLegRef.current.position.y = -0.5;
      }
    }

    // Whole body movement
    if (state === "vibing") {
      groupRef.current.position.y = Math.abs(Math.sin(t * 3)) * 0.08;
    } else if (state === "walking") {
      groupRef.current.position.y = Math.abs(Math.sin(t * 4)) * 0.03;
    } else if (state === "dancing") {
      groupRef.current.position.y = Math.abs(Math.sin(t * 5)) * 0.12;
      groupRef.current.rotation.y = Math.sin(t * 2) * 0.15;
    } else if (state === "sleeping") {
      groupRef.current.position.y = Math.sin(t * 0.5) * 0.02;
      groupRef.current.rotation.z = 0.1;
    } else if (state === "waving") {
      groupRef.current.position.y = 0;
      groupRef.current.rotation.y = 0;
    } else {
      groupRef.current.position.y = 0;
      groupRef.current.rotation.y = 0;
      groupRef.current.rotation.z = 0;
    }
  });

  return (
    <group ref={groupRef}>
      {/* Body / Torso */}
      <mesh position={[0, 1.0, 0]} material={clothesMat}>
        <capsuleGeometry args={[0.22, 0.5, 8, 16]} />
      </mesh>

      {/* Tattoo vine on arm area */}
      <mesh position={[0.28, 1.1, 0.08]} material={tattooMat}>
        <torusGeometry args={[0.06, 0.01, 8, 16]} />
      </mesh>

      {/* Head */}
      <mesh ref={headRef} position={[0, 1.55, 0]} material={skinMat}>
        <sphereGeometry args={[0.2, 16, 16]} />
        
        {/* Eyes */}
        <mesh position={[-0.07, 0.03, 0.17]} material={eyeMat}>
          <sphereGeometry args={[0.035, 8, 8]} />
        </mesh>
        <mesh position={[0.07, 0.03, 0.17]} material={eyeMat}>
          <sphereGeometry args={[0.035, 8, 8]} />
        </mesh>

        {/* Eyeliner (dark rings around eyes) */}
        <mesh position={[-0.07, 0.03, 0.16]} material={hairBlack}>
          <torusGeometry args={[0.04, 0.005, 8, 16]} />
        </mesh>
        <mesh position={[0.07, 0.03, 0.16]} material={hairBlack}>
          <torusGeometry args={[0.04, 0.005, 8, 16]} />
        </mesh>

        {/* Mouth */}
        <mesh ref={mouthRef} position={[0, -0.06, 0.18]} material={lipMat}>
          <sphereGeometry args={[0.03, 8, 8]} />
        </mesh>

        {/* Nose piercing */}
        <mesh position={[0.03, -0.01, 0.2]} material={piercingMat}>
          <torusGeometry args={[0.012, 0.003, 8, 16]} />
        </mesh>

        {/* Lip piercing */}
        <mesh position={[-0.02, -0.08, 0.19]} material={piercingMat}>
          <sphereGeometry args={[0.008, 8, 8]} />
        </mesh>

        {/* Eyebrow piercing */}
        <mesh position={[-0.09, 0.08, 0.16]} material={piercingMat} rotation={[0, 0, Math.PI / 4]}>
          <capsuleGeometry args={[0.004, 0.025, 4, 8]} />
        </mesh>

        {/* Ear piercings (multiple) */}
        <mesh position={[-0.19, 0.02, 0]} material={piercingMat}>
          <sphereGeometry args={[0.01, 8, 8]} />
        </mesh>
        <mesh position={[-0.19, 0.06, 0]} material={piercingMat}>
          <sphereGeometry args={[0.008, 8, 8]} />
        </mesh>
        <mesh position={[-0.18, 0.1, 0]} material={piercingMat}>
          <sphereGeometry args={[0.006, 8, 8]} />
        </mesh>
      </mesh>

      {/* Hair */}
      <group ref={hairRef} position={[0, 1.7, -0.02]}>
        {/* Main black hair mass */}
        <mesh material={hairBlack}>
          <sphereGeometry args={[0.23, 16, 16]} />
        </mesh>
        {/* Long strands - back */}
        <mesh position={[0, -0.2, -0.08]} material={hairBlack}>
          <capsuleGeometry args={[0.12, 0.6, 8, 8]} />
        </mesh>
        {/* Side strands */}
        <mesh position={[-0.15, -0.15, 0.05]} material={hairBlack} rotation={[0, 0, 0.2]}>
          <capsuleGeometry args={[0.05, 0.4, 8, 8]} />
        </mesh>
        <mesh position={[0.15, -0.15, 0.05]} material={hairBlack} rotation={[0, 0, -0.2]}>
          <capsuleGeometry args={[0.05, 0.4, 8, 8]} />
        </mesh>
        {/* Green streaks */}
        <mesh position={[-0.1, -0.1, 0.1]} material={hairGreen} rotation={[0.1, 0, 0.15]}>
          <capsuleGeometry args={[0.025, 0.35, 8, 8]} />
        </mesh>
        <mesh position={[0.05, -0.25, -0.05]} material={hairGreen} rotation={[0, 0, -0.1]}>
          <capsuleGeometry args={[0.02, 0.3, 8, 8]} />
        </mesh>
        {/* Purple streaks */}
        <mesh position={[0.12, -0.1, 0.08]} material={hairPurple} rotation={[0.1, 0, -0.15]}>
          <capsuleGeometry args={[0.025, 0.35, 8, 8]} />
        </mesh>
        <mesh position={[-0.05, -0.2, -0.06]} material={hairPurple} rotation={[0, 0, 0.1]}>
          <capsuleGeometry args={[0.02, 0.3, 8, 8]} />
        </mesh>
        {/* Bangs */}
        <mesh position={[0, -0.05, 0.18]} material={hairBlack}>
          <boxGeometry args={[0.35, 0.08, 0.05]} />
        </mesh>
      </group>

      {/* Arms */}
      <mesh ref={leftArmRef} position={[-0.3, 1.15, 0]} material={skinMat}>
        <capsuleGeometry args={[0.055, 0.45, 8, 8]} />
      </mesh>
      <mesh ref={rightArmRef} position={[0.3, 1.15, 0]} material={skinMat}>
        <capsuleGeometry args={[0.055, 0.45, 8, 8]} />
      </mesh>

      {/* Tattoo on left arm */}
      <mesh position={[-0.3, 1.0, 0.06]} material={tattooMat}>
        <torusGeometry args={[0.04, 0.008, 8, 16]} />
      </mesh>
      <mesh position={[-0.3, 0.9, 0.05]} material={tattooMat} rotation={[0, 0, Math.PI / 3]}>
        <torusGeometry args={[0.03, 0.006, 8, 16]} />
      </mesh>

      {/* Skirt / bottom */}
      <mesh position={[0, 0.55, 0]} material={clothesMat}>
        <coneGeometry args={[0.25, 0.4, 8]} />
      </mesh>

      {/* Legs */}
      <mesh ref={leftLegRef} position={[-0.1, 0.15, 0]} material={skinMat}>
        <capsuleGeometry args={[0.06, 0.4, 8, 8]} />
      </mesh>
      <mesh ref={rightLegRef} position={[0.1, 0.15, 0]} material={skinMat}>
        <capsuleGeometry args={[0.06, 0.4, 8, 8]} />
      </mesh>

      {/* Boots */}
      <mesh position={[-0.1, -0.15, 0.02]} material={bootsMat}>
        <boxGeometry args={[0.1, 0.12, 0.16]} />
      </mesh>
      <mesh position={[0.1, -0.15, 0.02]} material={bootsMat}>
        <boxGeometry args={[0.1, 0.12, 0.16]} />
      </mesh>

      {/* Choker necklace */}
      <mesh position={[0, 1.38, 0]} material={hairBlack}>
        <torusGeometry args={[0.15, 0.012, 8, 24]} />
      </mesh>
      {/* Pendant */}
      <mesh position={[0, 1.33, 0.14]} material={piercingMat}>
        <octahedronGeometry args={[0.02, 0]} />
      </mesh>
    </group>
  );
}

interface Nyx3DAvatarProps {
  state: NyxState;
  direction?: number;
  className?: string;
}

export function Nyx3DAvatar({ state, direction = 1, className = "" }: Nyx3DAvatarProps) {
  return (
    <div className={`${className}`} style={{ pointerEvents: "none" }}>
      <Canvas
        camera={{ position: [0, 1, 3], fov: 40 }}
        gl={{ alpha: true, antialias: true }}
        style={{ background: "transparent" }}
      >
        <ambientLight intensity={0.4} />
        <directionalLight position={[2, 3, 2]} intensity={0.8} color="#ffffff" />
        <pointLight position={[-1, 2, 1]} intensity={0.5} color="#2dd36f" />
        <pointLight position={[1, 1, 1]} intensity={0.3} color="#a855f7" />
        <NyxBody state={state} direction={direction} />
      </Canvas>
    </div>
  );
}

export type { NyxState };
