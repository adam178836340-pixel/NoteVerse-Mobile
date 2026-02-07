import React, { useRef, useMemo, useState } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei/native';
import {
  Group,
  Mesh,
  MathUtils,
  DoubleSide,
  BackSide,
  MeshStandardMaterial,
  Vector3,
  BufferGeometry,
  LineBasicMaterial
} from 'three';
import { PlanetNode, BodyType } from '../utils/universeUtils';

interface PlanetProps {
  planet: PlanetNode;
  onPress: (id: number) => void;
  isSelected: boolean;
}

// 黑洞组件 - 吸积盘效果
const Blackhole = React.memo(({ planet, onPress, isSelected }: PlanetProps) => {
  const groupRef = useRef<Group>(null);
  const meshRef = useRef<Mesh>(null);
  const diskRef = useRef<Mesh>(null);

  const stateRef = useRef({
    hovered: false,
    pressed: false,
    isSelected: isSelected
  });

  useMemo(() => {
    stateRef.current.isSelected = isSelected;
  }, [isSelected]);

  useFrame((state, delta) => {
    if (meshRef.current && diskRef.current) {
      meshRef.current.rotation.y += 0.2 * delta;
      diskRef.current.rotation.z += 1.0 * delta; // 吸积盘旋转
    }

    if (groupRef.current) {
      const { hovered, pressed, isSelected } = stateRef.current;
      let targetScale = 1;
      if (isSelected || hovered) targetScale = 1.3;
      if (pressed) targetScale = 1.1;

      if (Math.abs(groupRef.current.scale.x - targetScale) > 0.001) {
        const newScale = MathUtils.lerp(groupRef.current.scale.x, targetScale, 15 * delta);
        groupRef.current.scale.setScalar(newScale);
      }
    }
  });

  return (
    <group
      ref={groupRef}
      onClick={(e) => {
        e.stopPropagation();
        onPress(planet.id);
      }}
      onPointerOver={(e) => {
        e.stopPropagation();
        stateRef.current.hovered = true;
      }}
      onPointerOut={(e) => {
        e.stopPropagation();
        stateRef.current.hovered = false;
      }}
      onPointerDown={(e) => {
        e.stopPropagation();
        stateRef.current.pressed = true;
      }}
      onPointerUp={(e) => {
        e.stopPropagation();
        stateRef.current.pressed = false;
      }}
    >
      {/* 黑洞核心 */}
      <mesh ref={meshRef} position={planet.position}>
        <sphereGeometry args={[planet.size, 32, 32]} />
        <meshStandardMaterial
          color="#000000"
          emissive="#000000"
          roughness={0}
          metalness={1}
        />
      </mesh>
      {/* 吸积盘 */}
      <mesh ref={diskRef} position={planet.position} rotation={[Math.PI / 2.5, 0, 0]} raycast={null}>
        <torusGeometry args={[planet.size * 2, planet.size * 0.3, 16, 100]} />
        <meshBasicMaterial
          color="#fbbf24"
          transparent
          opacity={0.6}
          side={DoubleSide}
        />
      </mesh>
      {/* 外层光环 */}
      <mesh position={planet.position} rotation={[Math.PI / 2.5, 0, 0]} raycast={null}>
        <torusGeometry args={[planet.size * 3, planet.size * 0.1, 16, 100]} />
        <meshBasicMaterial
          color="#ef4444"
          transparent
          opacity={0.3}
          side={DoubleSide}
        />
      </mesh>
    </group>
  );
});

// 恒星组件 - 发光效果
const Star = React.memo(({ planet, onPress, isSelected }: PlanetProps) => {
  const groupRef = useRef<Group>(null);
  const meshRef = useRef<Mesh>(null);
  const glowRef = useRef<Mesh>(null);

  const stateRef = useRef({
    hovered: false,
    pressed: false,
    isSelected: isSelected
  });

  useMemo(() => {
    stateRef.current.isSelected = isSelected;
  }, [isSelected]);

  useFrame((state, delta) => {
    if (meshRef.current && glowRef.current) {
      meshRef.current.rotation.y += 0.4 * delta;
      // 脉动效果
      const pulse = Math.sin(state.clock.elapsedTime * 2) * 0.1 + 1;
      glowRef.current.scale.setScalar(pulse);
    }

    if (groupRef.current) {
      const { hovered, pressed, isSelected } = stateRef.current;
      let targetScale = 1;
      if (isSelected || hovered) targetScale = 1.3;
      if (pressed) targetScale = 1.1;

      if (Math.abs(groupRef.current.scale.x - targetScale) > 0.001) {
        const newScale = MathUtils.lerp(groupRef.current.scale.x, targetScale, 15 * delta);
        groupRef.current.scale.setScalar(newScale);
      }
    }
  });

  return (
    <group
      ref={groupRef}
      onClick={(e) => {
        e.stopPropagation();
        onPress(planet.id);
      }}
      onPointerOver={(e) => {
        e.stopPropagation();
        stateRef.current.hovered = true;
      }}
      onPointerOut={(e) => {
        e.stopPropagation();
        stateRef.current.hovered = false;
      }}
      onPointerDown={(e) => {
        e.stopPropagation();
        stateRef.current.pressed = true;
      }}
      onPointerUp={(e) => {
        e.stopPropagation();
        stateRef.current.pressed = false;
      }}
    >
      {/* 恒星核心 */}
      <mesh ref={meshRef} position={planet.position}>
        <sphereGeometry args={[planet.size, 32, 32]} />
        <meshStandardMaterial
          color={planet.color}
          emissive={planet.color}
          emissiveIntensity={1.5}
          roughness={0.1}
          metalness={0.1}
        />
      </mesh>
      {/* 外层光晕 */}
      <mesh ref={glowRef} position={planet.position} raycast={null}>
        <sphereGeometry args={[planet.size * 1.5, 32, 32]} />
        <meshBasicMaterial
          color={planet.color}
          transparent
          opacity={0.3}
          side={BackSide}
        />
      </mesh>
      {/* 点光源 */}
      <pointLight position={planet.position} intensity={2} distance={20} color={planet.color} />
    </group>
  );
});

// 彗星组件 - 尾巴效果
const Comet = React.memo(({ planet, onPress, isSelected }: PlanetProps) => {
  const groupRef = useRef<Group>(null);
  const meshRef = useRef<Mesh>(null);

  const stateRef = useRef({
    hovered: false,
    pressed: false,
    isSelected: isSelected
  });

  useMemo(() => {
    stateRef.current.isSelected = isSelected;
  }, [isSelected]);

  useFrame((state, delta) => {
    if (meshRef.current) {
      meshRef.current.rotation.y += 1.0 * delta;
    }

    if (groupRef.current) {
      const { hovered, pressed, isSelected } = stateRef.current;
      let targetScale = 1;
      if (isSelected || hovered) targetScale = 1.3;
      if (pressed) targetScale = 1.1;

      if (Math.abs(groupRef.current.scale.x - targetScale) > 0.001) {
        const newScale = MathUtils.lerp(groupRef.current.scale.x, targetScale, 15 * delta);
        groupRef.current.scale.setScalar(newScale);
      }
    }
  });

  // 彗星尾巴的粒子
  const tailPositions = useMemo(() => {
    const positions = new Float32Array(50 * 3);
    for (let i = 0; i < 50; i++) {
      const i3 = i * 3;
      const offset = i * 0.15;
      positions[i3] = planet.position[0] - offset;
      positions[i3 + 1] = planet.position[1] - offset * 0.5;
      positions[i3 + 2] = planet.position[2] - offset * 0.3;
    }
    return positions;
  }, [planet.position]);

  return (
    <group
      ref={groupRef}
      onClick={(e) => {
        e.stopPropagation();
        onPress(planet.id);
      }}
      onPointerOver={(e) => {
        e.stopPropagation();
        stateRef.current.hovered = true;
      }}
      onPointerOut={(e) => {
        e.stopPropagation();
        stateRef.current.hovered = false;
      }}
      onPointerDown={(e) => {
        e.stopPropagation();
        stateRef.current.pressed = true;
      }}
      onPointerUp={(e) => {
        e.stopPropagation();
        stateRef.current.pressed = false;
      }}
    >
      {/* 彗星核心 */}
      <mesh ref={meshRef} position={planet.position}>
        <sphereGeometry args={[planet.size, 32, 32]} />
        <meshStandardMaterial
          color={planet.color}
          emissive={planet.color}
          emissiveIntensity={0.8}
          roughness={0.3}
          metalness={0.5}
        />
      </mesh>
      {/* 彗星尾巴 */}
      <points raycast={null}>
        <bufferGeometry>
          <bufferAttribute
            attach="attributes-position"
            count={tailPositions.length / 3}
            array={tailPositions}
            itemSize={3}
            args={[tailPositions, 3]}
          />
        </bufferGeometry>
        <pointsMaterial size={planet.size * 0.5} color={planet.color} transparent opacity={0.6} />
      </points>
    </group>
  );
});

// 超新星组件 - 爆发效果
const Supernova = React.memo(({ planet, onPress, isSelected }: PlanetProps) => {
  const groupRef = useRef<Group>(null);
  const meshRef = useRef<Mesh>(null);
  const burstRef = useRef<Mesh>(null);

  const stateRef = useRef({
    hovered: false,
    pressed: false,
    isSelected: isSelected
  });

  useMemo(() => {
    stateRef.current.isSelected = isSelected;
  }, [isSelected]);

  useFrame((state, delta) => {
    if (meshRef.current && burstRef.current) {
      meshRef.current.rotation.y += 0.8 * delta;
      // 爆发动画
      const burst = Math.sin(state.clock.elapsedTime * 3) * 0.3 + 1.3;
      burstRef.current.scale.setScalar(burst);
    }

    if (groupRef.current) {
      const { hovered, pressed, isSelected } = stateRef.current;
      let targetScale = 1;
      if (isSelected || hovered) targetScale = 1.3;
      if (pressed) targetScale = 1.1;

      if (Math.abs(groupRef.current.scale.x - targetScale) > 0.001) {
        const newScale = MathUtils.lerp(groupRef.current.scale.x, targetScale, 15 * delta);
        groupRef.current.scale.setScalar(newScale);
      }
    }
  });

  return (
    <group
      ref={groupRef}
      onClick={(e) => {
        e.stopPropagation();
        onPress(planet.id);
      }}
      onPointerOver={(e) => {
        e.stopPropagation();
        stateRef.current.hovered = true;
      }}
      onPointerOut={(e) => {
        e.stopPropagation();
        stateRef.current.hovered = false;
      }}
      onPointerDown={(e) => {
        e.stopPropagation();
        stateRef.current.pressed = true;
      }}
      onPointerUp={(e) => {
        e.stopPropagation();
        stateRef.current.pressed = false;
      }}
    >
      {/* 超新星核心 */}
      <mesh ref={meshRef} position={planet.position}>
        <sphereGeometry args={[planet.size, 32, 32]} />
        <meshStandardMaterial
          color={planet.color}
          emissive={planet.color}
          emissiveIntensity={2}
          roughness={0}
          metalness={0.3}
        />
      </mesh>
      {/* 爆发光环 */}
      <mesh ref={burstRef} position={planet.position} raycast={null}>
        <sphereGeometry args={[planet.size * 1.8, 32, 32]} />
        <meshBasicMaterial
          color="#ef4444"
          transparent
          opacity={0.4}
          side={BackSide}
        />
      </mesh>
      {/* 外层冲击波 */}
      <mesh position={planet.position} raycast={null}>
        <sphereGeometry args={[planet.size * 2.5, 32, 32]} />
        <meshBasicMaterial
          color="#fbbf24"
          transparent
          opacity={0.15}
          side={BackSide}
        />
      </mesh>
    </group>
  );
});

// 普通行星/卫星组件
const Planet = React.memo(({ planet, onPress, isSelected }: PlanetProps) => {
  const meshRef = useRef<Mesh>(null);

  // Optimization: Use ref for all interaction/state to maintain a stable useFrame loop
  // This prevents the useFrame callback from being recreated on every prop change
  const stateRef = useRef({
    hovered: false,
    pressed: false,
    isSelected: isSelected,
    baseSize: planet.size
  });

  // Sync props to ref
  useMemo(() => {
    stateRef.current.isSelected = isSelected;
    stateRef.current.baseSize = planet.size;
  }, [isSelected, planet.size]);

  useFrame((state, delta) => {
    if (!meshRef.current) return;

    // Rotation - optimized to run consistently
    meshRef.current.rotation.y += 0.5 * delta;

    const { hovered, pressed, isSelected, baseSize } = stateRef.current;

    // Scale animation
    let targetScale = baseSize;
    if (isSelected || hovered) targetScale = baseSize * 1.3;
    if (pressed) targetScale = baseSize * 1.1; // Tactile feedback

    // Optimization: Only update scale if significant difference
    if (Math.abs(meshRef.current.scale.x - targetScale) > 0.001) {
      const newScale = MathUtils.lerp(meshRef.current.scale.x, targetScale, 15 * delta);
      meshRef.current.scale.setScalar(newScale);
    }

    // Emissive intensity animation
    const material = meshRef.current.material as MeshStandardMaterial;
    if (material) {
      const targetIntensity = (isSelected || hovered) ? 0.5 : 0.2;
      // Optimization: Only update material if significant difference
      if (Math.abs(material.emissiveIntensity - targetIntensity) > 0.01) {
        material.emissiveIntensity = MathUtils.lerp(
          material.emissiveIntensity,
          targetIntensity,
          10 * delta
        );
      }
    }
  });

  return (
    <mesh
      ref={meshRef}
      position={planet.position}
      onClick={(e) => {
        e.stopPropagation();
        onPress(planet.id);
      }}
      onPointerOver={(e) => {
        e.stopPropagation(); // Stop propagation to avoid hovering background/stars
        stateRef.current.hovered = true;
      }}
      onPointerOut={(e) => {
        e.stopPropagation();
        stateRef.current.hovered = false;
      }}
      onPointerDown={(e) => {
        e.stopPropagation();
        stateRef.current.pressed = true;
      }}
      onPointerUp={(e) => {
        e.stopPropagation();
        stateRef.current.pressed = false;
      }}
    >
      <sphereGeometry args={[1, 32, 32]} />
      <meshStandardMaterial
        color={planet.color}
        emissive={planet.color}
        emissiveIntensity={0.2}
        roughness={planet.bodyType === 'moon' ? 0.9 : 0.7}
        metalness={planet.bodyType === 'moon' ? 0.1 : 0.3}
      />
      {/* 添加光环效果（选中时） */}
      {isSelected && (
        <mesh rotation={[Math.PI / 2, 0, 0]} raycast={null}>
          <ringGeometry args={[1.5, 2, 32]} />
          <meshBasicMaterial
            color={planet.color}
            transparent
            opacity={0.3}
            side={DoubleSide}
          />
        </mesh>
      )}
    </mesh>
  );
});

// 天体渲染路由器
function CelestialBody({ planet, onPress, isSelected }: PlanetProps) {
  switch (planet.bodyType) {
    case 'blackhole':
      return <Blackhole planet={planet} onPress={onPress} isSelected={isSelected} />;
    case 'star':
      return <Star planet={planet} onPress={onPress} isSelected={isSelected} />;
    case 'comet':
      return <Comet planet={planet} onPress={onPress} isSelected={isSelected} />;
    case 'supernova':
      return <Supernova planet={planet} onPress={onPress} isSelected={isSelected} />;
    default:
      return <Planet planet={planet} onPress={onPress} isSelected={isSelected} />;
  }
}

interface ConnectionLineProps {
  start: [number, number, number];
  end: [number, number, number];
  color: string;
  opacity: number;
}

function ConnectionLine({ start, end, color, opacity }: ConnectionLineProps) {
  const points = useMemo(() => {
    return [new Vector3(...start), new Vector3(...end)];
  }, [start, end]);

  const lineGeometry = useMemo(() => {
    const geometry = new BufferGeometry().setFromPoints(points);
    return geometry;
  }, [points]);

  const lineMaterial = useMemo(() => {
    return new LineBasicMaterial({ color, transparent: true, opacity });
  }, [color, opacity]);

  return (
    <line>
      <primitive object={lineGeometry} attach="geometry" />
      <primitive object={lineMaterial} attach="material" />
    </line>
  );
}

interface StarFieldProps {
  count?: number;
}

function StarField({ count = 1000 }: StarFieldProps) {
  const points = useMemo(() => {
    const positions = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      const i3 = i * 3;
      const radius = 50 + Math.random() * 50;
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(2 * Math.random() - 1);

      positions[i3] = radius * Math.sin(phi) * Math.cos(theta);
      positions[i3 + 1] = radius * Math.sin(phi) * Math.sin(theta);
      positions[i3 + 2] = radius * Math.cos(phi);
    }
    return positions;
  }, [count]);

  return (
    <points>
      <bufferGeometry>
        <bufferAttribute
          attach="attributes-position"
          count={points.length / 3}
          array={points}
          itemSize={3}
          args={[points, 3]}
        />
      </bufferGeometry>
      <pointsMaterial size={0.1} color="#ffffff" transparent opacity={0.6} />
    </points>
  );
}


export interface Universe3DProps {
  planets: PlanetNode[];
  connections: Array<{ source: number; target: number; strength: number }>;
  onPlanetPress: (id: number) => void;
  selectedPlanetId?: number;
  autoRotate?: boolean;
}

export function Universe3D({
  planets,
  connections,
  onPlanetPress,
  selectedPlanetId,
  autoRotate = true,
}: Universe3DProps) {
  // 创建连接线数据
  const connectionLines = useMemo(() => {
    return connections.map(conn => {
      const sourcePlanet = planets.find(p => p.id === conn.source);
      const targetPlanet = planets.find(p => p.id === conn.target);

      if (!sourcePlanet || !targetPlanet) return null;

      return {
        start: sourcePlanet.position,
        end: targetPlanet.position,
        color: sourcePlanet.color,
        opacity: 0.2 + conn.strength * 0.3,
      };
    }).filter(Boolean) as ConnectionLineProps[];
  }, [planets, connections]);

  return (
    <Canvas
      camera={{ position: [0, 10, 30], fov: 60 }}
      style={{ background: '#000814' }}
    >
      {/* 环境光 */}
      <ambientLight intensity={0.3} />

      {/* 主光源 */}
      <pointLight position={[10, 10, 10]} intensity={1} />
      <pointLight position={[-10, -10, -10]} intensity={0.5} color="#4f46e5" />

      {/* 星空背景 */}
      <StarField count={2000} />

      {/* 相机控制器 - 使用 OrbitControls 替代自定义实现，提供更好的触摸交互 */}
      <OrbitControls
        makeDefault
        autoRotate={autoRotate}
        autoRotateSpeed={0.5}
        enableZoom={true}
        enablePan={true}
        enableRotate={true}
        zoomSpeed={1.0}
        rotateSpeed={1.0}
        dampingFactor={0.05}
        enableDamping={true}
        minDistance={5}
        maxDistance={100}
      />

      {/* 天体 */}
      {planets.map(planet => (
        <CelestialBody
          key={planet.id}
          planet={planet}
          onPress={onPlanetPress}
          isSelected={planet.id === selectedPlanetId}
        />
      ))}

      {/* 连接线 */}
      {connectionLines.map((line, index) => (
        <ConnectionLine
          key={index}
          start={line.start}
          end={line.end}
          color={line.color}
          opacity={line.opacity}
        />
      ))}
    </Canvas>
  );
}

export default Universe3D;
