import { useMemo, useRef } from 'react'
import { Canvas, useFrame } from '@react-three/fiber'
import * as THREE from 'three'

/**
 * "Gêmeo digital" do território: relevo topográfico com curvas de nível,
 * varredura LiDAR, rota de operação e máquina autônoma percorrendo o terreno.
 * 100% procedural — nenhum asset externo.
 */

const GREEN = new THREE.Color('#4CAF50')
const ORANGE = new THREE.Color('#FF8A00')

function heightAt(x, z) {
  return (
    1.5 * Math.sin(x * 0.17 + 0.5) * Math.cos(z * 0.21) +
    0.8 * Math.sin(x * 0.41 + z * 0.33) +
    0.3 * Math.sin(x * 0.93 - z * 0.71) +
    2.2 * Math.exp(-((x - 7) ** 2 + (z + 4) ** 2) / 22) -
    0.6
  )
}

const terrainVert = /* glsl */ `
  varying vec3 vWorld;
  varying float vH;
  void main() {
    vec4 w = modelMatrix * vec4(position, 1.0);
    vWorld = w.xyz;
    vH = position.y;
    gl_Position = projectionMatrix * viewMatrix * w;
  }
`

const terrainFrag = /* glsl */ `
  uniform float uTime;
  uniform vec3 uGreen;
  uniform vec3 uCam;
  varying vec3 vWorld;
  varying float vH;

  float aaLine(float v, float scale) {
    float s = v * scale;
    float f = abs(fract(s - 0.5) - 0.5) / fwidth(s);
    return 1.0 - clamp(f, 0.0, 1.0);
  }

  void main() {
    float contour = aaLine(vH, 3.0);
    float major = aaLine(vH, 0.75);
    float grid = max(aaLine(vWorld.x, 0.5), aaLine(vWorld.z, 0.5));

    // varredura LiDAR: anel que se expande a partir da máquina-base
    float r = length(vWorld.xz - vec2(-2.0, 2.0));
    float wave = mod(uTime * 4.5, 34.0);
    float band = smoothstep(2.4, 0.0, abs(r - wave)) * (1.0 - wave / 34.0);
    float trail = smoothstep(0.0, 6.0, wave - r) * smoothstep(wave, wave - 9.0, r) * 0.25;

    float lum = contour * 0.32 + major * 0.55 + grid * 0.07 + band * (0.35 + contour * 1.4) + trail * contour;
    vec3 col = vec3(0.02, 0.035, 0.025) + uGreen * lum;

    float dist = length(vWorld - uCam);
    float fog = smoothstep(40.0, 16.0, dist);
    gl_FragColor = vec4(col * fog, 1.0);
  }
`

function Terrain() {
  const mat = useRef()
  const geometry = useMemo(() => {
    const g = new THREE.PlaneGeometry(64, 44, 220, 150)
    g.rotateX(-Math.PI / 2)
    const p = g.attributes.position
    for (let i = 0; i < p.count; i++) p.setY(i, heightAt(p.getX(i), p.getZ(i)))
    g.computeVertexNormals()
    return g
  }, [])
  const uniforms = useMemo(
    () => ({ uTime: { value: 0 }, uGreen: { value: GREEN }, uCam: { value: new THREE.Vector3() } }),
    [],
  )
  useFrame((state) => {
    if (!mat.current) return
    mat.current.uniforms.uTime.value = state.clock.elapsedTime
    mat.current.uniforms.uCam.value.copy(state.camera.position)
  })
  return (
    <mesh geometry={geometry}>
      <shaderMaterial ref={mat} vertexShader={terrainVert} fragmentShader={terrainFrag} uniforms={uniforms} />
    </mesh>
  )
}

const ROUTE = [
  [-12, 6], [-8, 3.5], [-4, 4.5], [-1, 1], [3, -0.5], [6, 1.8], [9, -1.5], [12, -4], [8, -7], [3, -5], [-2, -6.5], [-7, -3], [-12, 6],
]

function Route({ still }) {
  const marker = useRef()
  const ring = useRef()
  // rota desenhada em planta e "assentada" no relevo ponto a ponto
  const curve = useMemo(() => {
    const flat = new THREE.CatmullRomCurve3(ROUTE.map(([x, z]) => new THREE.Vector3(x, 0, z)), true, 'centripetal')
    const pts = flat.getSpacedPoints(500).map((p) => new THREE.Vector3(p.x, heightAt(p.x, p.z) + 0.12, p.z))
    return new THREE.CatmullRomCurve3(pts, true)
  }, [])
  const tube = useMemo(() => new THREE.TubeGeometry(curve, 900, 0.05, 6, true), [curve])
  const tmp = useMemo(() => ({ p: new THREE.Vector3(), t: new THREE.Vector3() }), [])

  useFrame((state) => {
    const u = still ? 0.2 : (state.clock.elapsedTime * 0.012) % 1
    curve.getPointAt(u, tmp.p)
    curve.getTangentAt(u, tmp.t)
    if (marker.current) {
      marker.current.position.copy(tmp.p)
      marker.current.position.y += 0.22
      marker.current.rotation.y = Math.atan2(tmp.t.x, tmp.t.z)
    }
    if (ring.current) {
      const s = 1 + ((state.clock.elapsedTime * 0.8) % 1) * 2.5
      ring.current.scale.setScalar(s)
      ring.current.material.opacity = 0.7 * (1 - (s - 1) / 2.5)
      ring.current.position.set(tmp.p.x, tmp.p.y + 0.02, tmp.p.z)
    }
  })

  return (
    <group>
      <mesh geometry={tube}>
        <meshBasicMaterial color={GREEN} transparent opacity={0.85} blending={THREE.AdditiveBlending} depthWrite={false} />
      </mesh>
      <group ref={marker}>
        {/* máquina: chassi + esteiras + mastro de sensores */}
        <mesh position={[0, 0.1, 0]}>
          <boxGeometry args={[0.55, 0.22, 0.85]} />
          <meshBasicMaterial color="#d8f5d9" />
        </mesh>
        {[-0.33, 0.33].map((x) => (
          <mesh key={x} position={[x, -0.02, 0]}>
            <boxGeometry args={[0.14, 0.16, 0.95]} />
            <meshBasicMaterial color={GREEN} />
          </mesh>
        ))}
        <mesh position={[0, 0.42, -0.15]}>
          <cylinderGeometry args={[0.02, 0.02, 0.45]} />
          <meshBasicMaterial color={ORANGE} />
        </mesh>
        <mesh position={[0, 0.68, -0.15]}>
          <sphereGeometry args={[0.07, 12, 12]} />
          <meshBasicMaterial color={ORANGE} />
        </mesh>
      </group>
      <mesh ref={ring} rotation-x={-Math.PI / 2}>
        <ringGeometry args={[0.55, 0.62, 48]} />
        <meshBasicMaterial color={GREEN} transparent blending={THREE.AdditiveBlending} depthWrite={false} />
      </mesh>
    </group>
  )
}

const BEACONS = [
  { x: 7, z: -4, c: GREEN }, { x: -9, z: -5, c: GREEN }, { x: 9, z: 6, c: ORANGE }, { x: 12, z: 3, c: GREEN }, { x: 1, z: -9, c: GREEN },
]

function Beacons() {
  const rings = useRef([])
  useFrame((state) => {
    rings.current.forEach((r, i) => {
      if (!r) return
      const k = (state.clock.elapsedTime * 0.5 + i * 0.27) % 1
      r.scale.setScalar(0.4 + k * 2.2)
      r.material.opacity = 0.8 * (1 - k)
    })
  })
  return BEACONS.map((b, i) => {
    const y = heightAt(b.x, b.z)
    return (
      <group key={i} position={[b.x, y, b.z]}>
        <mesh position={[0, 1.6, 0]}>
          <cylinderGeometry args={[0.015, 0.015, 3.2, 6]} />
          <meshBasicMaterial color={b.c} transparent opacity={0.55} blending={THREE.AdditiveBlending} depthWrite={false} />
        </mesh>
        <mesh position={[0, 3.25, 0]}>
          <octahedronGeometry args={[0.12]} />
          <meshBasicMaterial color={b.c} />
        </mesh>
        <mesh ref={(el) => (rings.current[i] = el)} rotation-x={-Math.PI / 2} position-y={0.05}>
          <ringGeometry args={[0.45, 0.5, 40]} />
          <meshBasicMaterial color={b.c} transparent blending={THREE.AdditiveBlending} depthWrite={false} />
        </mesh>
      </group>
    )
  })
}

function CameraRig({ still }) {
  const target = useMemo(() => new THREE.Vector3(4, 0, -1.5), [])
  useFrame((state, dt) => {
    const t = state.clock.elapsedTime
    const cam = state.camera
    const px = still ? 0 : state.pointer.x
    const py = still ? 0 : state.pointer.y
    const tx = 3 + Math.sin(t * 0.06) * 2.5 + px * 1.8
    const ty = 14 + py * 1
    const tz = 18 + Math.cos(t * 0.05) * 1.5
    cam.position.x = THREE.MathUtils.damp(cam.position.x, tx, 1.5, dt)
    cam.position.y = THREE.MathUtils.damp(cam.position.y, ty, 1.5, dt)
    cam.position.z = THREE.MathUtils.damp(cam.position.z, tz, 1.5, dt)
    cam.lookAt(target)
  })
  return null
}

export default function TerrainScene({ still = false }) {
  return (
    <Canvas
      dpr={[1, 1.75]}
      camera={{ position: [3, 14, 18], fov: 40, near: 0.1, far: 100 }}
      gl={{ antialias: true, powerPreference: 'high-performance' }}
      frameloop={still ? 'demand' : 'always'}
      style={{ background: '#050806' }}
    >
      <CameraRig still={still} />
      <Terrain />
      <Route still={still} />
      <Beacons />
    </Canvas>
  )
}
