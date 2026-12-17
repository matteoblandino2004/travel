// Imperative animation + gesture code: opt out of the React Compiler for this file.
/* eslint-disable react-hooks/refs, react-hooks/immutability, react-hooks/purity */
import { geoArea, geoContains, geoGraticule10, geoOrthographic, geoPath } from 'd3-geo';
import type { Feature, FeatureCollection, Geometry } from 'geojson';
import { useEffect, useMemo, useRef, useState } from 'react';
import { View } from 'react-native';
import {
  GestureDetector,
  usePanGesture,
  usePinchGesture,
  useSimultaneousGestures,
  useTapGesture,
} from 'react-native-gesture-handler';
import Svg, { Circle, Defs, Path, RadialGradient, Stop } from 'react-native-svg';

import world from '@/data/world.geo.json';
import { country } from '@/lib/countries';

import { C } from './ui';

type CountryFeature = Feature<Geometry, object> & { id: string };
const FEATURES = (world as unknown as FeatureCollection<Geometry>).features as CountryFeature[];
// Countries too small to tap or see on a whole-globe view get a dot when highlighted.
const TINY = new Set(FEATURES.filter((f) => geoArea(f) < 0.00035).map((f) => f.id));
const GRATICULE = geoGraticule10();

export interface GlobeArc {
  id: string;
  mode: 'flight' | 'train';
  from: [number, number]; // [lon, lat]
  to: [number, number];
}

interface Props {
  size: number;
  visited: Set<string>;
  planned?: Set<string>;
  friends?: Set<string>;
  arcs?: GlobeArc[];
  focus?: string | null; // country code to spin to
  autoRotate?: boolean;
  onSelect?: (code: string) => void;
}

const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));

export function Globe({ size, visited, planned, friends, arcs = [], focus, autoRotate = true, onSelect }: Props) {
  'use no memo';
  const [rotation, setRotation] = useState<[number, number]>([-10, -25]);
  const [zoom, setZoom] = useState(1);
  const interacting = useRef(false);
  const lastInteraction = useRef(0);
  const panStart = useRef<[number, number]>([0, 0]);
  const pinchStart = useRef(1);
  const velocity = useRef<[number, number]>([0, 0]);
  const rotationRef = useRef(rotation);
  rotationRef.current = rotation;
  const zoomRef = useRef(zoom);
  zoomRef.current = zoom;

  const radius = (size / 2) * 0.9;

  const projection = useMemo(
    () =>
      geoOrthographic()
        .scale(radius * zoom)
        .translate([size / 2, size / 2])
        .rotate([rotation[0], rotation[1], 0])
        .clipAngle(90),
    [radius, zoom, size, rotation],
  );

  const paths = useMemo(() => {
    const path = geoPath(projection);
    const collect = (pred: (f: CountryFeature) => boolean) =>
      path({ type: 'FeatureCollection', features: FEATURES.filter(pred) }) ?? '';
    const isVisited = (f: CountryFeature) => visited.has(f.id);
    const isPlanned = (f: CountryFeature) => !visited.has(f.id) && !!planned?.has(f.id);
    const isFriend = (f: CountryFeature) => !visited.has(f.id) && !planned?.has(f.id) && !!friends?.has(f.id);

    const dotCodes = [...visited, ...(planned ?? [])].filter((c) => TINY.has(c) || !country(c).hasShape);
    const dots = dotCodes
      .map((code) => ({ code, center: country(code).center, planned: !visited.has(code) }))
      .filter((d): d is { code: string; center: [number, number]; planned: boolean } => !!d.center);

    const lines = (mode: GlobeArc['mode']) =>
      path({ type: 'MultiLineString', coordinates: arcs.filter((a) => a.mode === mode).map((a) => [a.from, a.to]) }) ?? '';
    const endpoints = path.pointRadius(2.4)({
      type: 'MultiPoint',
      coordinates: arcs.flatMap((a) => [a.from, a.to]),
    });
    const dotPath = (isPlanned: boolean) =>
      path.pointRadius(4)({
        type: 'MultiPoint',
        coordinates: dots.filter((d) => d.planned === isPlanned).map((d) => d.center),
      }) ?? '';

    return {
      graticule: path(GRATICULE) ?? '',
      land: collect((f) => !isVisited(f) && !isPlanned(f) && !isFriend(f)),
      friends: collect(isFriend),
      visited: collect(isVisited),
      planned: collect(isPlanned),
      flights: lines('flight'),
      trains: lines('train'),
      endpoints: endpoints ?? '',
      visitedDots: dotPath(false),
      plannedDots: dotPath(true),
    };
  }, [projection, visited, planned, friends, arcs]);

  // Spin to a country when asked.
  useEffect(() => {
    if (!focus) return;
    const center = country(focus).center;
    if (!center) return;
    animateTo([-center[0], clamp(-center[1], -70, 70)]);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [focus]);

  const animFrame = useRef<number | null>(null);
  function stopAnimation() {
    if (animFrame.current != null) cancelAnimationFrame(animFrame.current);
    animFrame.current = null;
  }
  function animateTo(target: [number, number]) {
    stopAnimation();
    const start = rotationRef.current;
    const dLon = ((((target[0] - start[0]) % 360) + 540) % 360) - 180; // shortest way round
    const dLat = target[1] - start[1];
    const t0 = Date.now();
    const step = () => {
      const t = Math.min(1, (Date.now() - t0) / 900);
      const e = 1 - Math.pow(1 - t, 3);
      setRotation([start[0] + dLon * e, start[1] + dLat * e]);
      if (t < 1) animFrame.current = requestAnimationFrame(step);
      else lastInteraction.current = Date.now();
    };
    lastInteraction.current = Date.now() + 1000;
    animFrame.current = requestAnimationFrame(step);
  }

  // Idle spin + inertia after a flick.
  useEffect(() => {
    let raf = 0;
    let last = Date.now();
    const tick = () => {
      const now = Date.now();
      const dt = Math.min(64, now - last) / 1000;
      last = now;
      if (!interacting.current && animFrame.current == null) {
        const [vx, vy] = velocity.current;
        if (Math.abs(vx) > 0.5 || Math.abs(vy) > 0.5) {
          setRotation(([l, p]) => [l + vx * dt, clamp(p + vy * dt, -80, 80)]);
          const decay = Math.pow(0.04, dt);
          velocity.current = [vx * decay, vy * decay];
        } else if (autoRotate && now - lastInteraction.current > 2500) {
          setRotation(([l, p]) => [l + 6 * dt, p]);
        }
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [autoRotate]);

  const degPerPx = () => 70 / (radius * zoomRef.current);

  const pan = usePanGesture({
    runOnJS: true,
    onBegin: () => {
      stopAnimation();
      interacting.current = true;
      velocity.current = [0, 0];
      panStart.current = rotationRef.current;
    },
    onUpdate: (e) => {
      const k = degPerPx();
      setRotation([panStart.current[0] + e.translationX * k, clamp(panStart.current[1] - e.translationY * k, -80, 80)]);
    },
    onDeactivate: (e) => {
      const k = degPerPx();
      velocity.current = [e.velocityX * k, -e.velocityY * k];
    },
    onFinalize: () => {
      interacting.current = false;
      lastInteraction.current = Date.now();
    },
  });

  const pinch = usePinchGesture({
    runOnJS: true,
    onBegin: () => {
      interacting.current = true;
      pinchStart.current = zoomRef.current;
    },
    onUpdate: (e) => setZoom(clamp(pinchStart.current * e.scale, 0.85, 6)),
    onFinalize: () => {
      interacting.current = false;
      lastInteraction.current = Date.now();
    },
  });

  const tapGesture = useTapGesture({
    runOnJS: true,
    onActivate: (e) => {
      lastInteraction.current = Date.now();
      const code = hitTest(e.x, e.y);
      if (code) onSelect?.(code);
    },
  });

  function hitTest(x: number, y: number): string | null {
    const r = radius * zoomRef.current;
    if (Math.hypot(x - size / 2, y - size / 2) > r) return null;
    const lonLat = projection.invert?.([x, y]);
    if (!lonLat || Number.isNaN(lonLat[0])) return null;
    // Small highlighted countries first (they're drawn as dots).
    for (const code of [...visited, ...(planned ?? [])]) {
      const c = country(code).center;
      if (!c || !(TINY.has(code) || !country(code).hasShape)) continue;
      const p = projection(c);
      if (p && Math.hypot(p[0] - x, p[1] - y) < 14) return code;
    }
    const hit = FEATURES.find((f) => geoContains(f, lonLat));
    return hit?.id ?? null;
  }

  const gesture = useSimultaneousGestures(pan, pinch, tapGesture);
  const r = radius * zoom;
  const cx = size / 2;

  return (
    <GestureDetector gesture={gesture}>
      <View style={{ width: size, height: size }}>
        <Svg width={size} height={size}>
          <Defs>
            <RadialGradient id="ocean" cx="38%" cy="32%" r="75%">
              <Stop offset="0" stopColor={C.ocean1} />
              <Stop offset="1" stopColor={C.ocean2} />
            </RadialGradient>
            <RadialGradient id="glow" cx="50%" cy="50%" r="50%">
              <Stop offset="0.8" stopColor="#3D7BFF" stopOpacity="0.35" />
              <Stop offset="1" stopColor="#3D7BFF" stopOpacity="0" />
            </RadialGradient>
            <RadialGradient id="shade" cx="35%" cy="30%" r="80%">
              <Stop offset="0.5" stopColor="#000" stopOpacity="0" />
              <Stop offset="1" stopColor="#000" stopOpacity="0.45" />
            </RadialGradient>
          </Defs>
          <Circle cx={cx} cy={cx} r={r * 1.1} fill="url(#glow)" />
          <Circle cx={cx} cy={cx} r={r} fill="url(#ocean)" />
          <Path d={paths.graticule} stroke="#ffffff" strokeOpacity={0.06} strokeWidth={0.6} fill="none" />
          <Path d={paths.land} fill={C.land} stroke={C.landStroke} strokeWidth={0.5} />
          <Path d={paths.friends} fill="#3A4F8C" stroke={C.landStroke} strokeWidth={0.5} />
          <Path d={paths.planned} fill={C.planned} fillOpacity={0.35} stroke={C.planned} strokeWidth={1} strokeDasharray="3,2" />
          <Path d={paths.visited} fill={C.visited} stroke="#FFD2A8" strokeWidth={0.6} />
          <Path d={paths.plannedDots} fill={C.planned} />
          <Path d={paths.visitedDots} fill={C.visited} stroke="#FFD2A8" strokeWidth={1} />
          <Path d={paths.trains} stroke={C.train} strokeWidth={1.6} fill="none" strokeLinecap="round" strokeDasharray="4,3" />
          <Path d={paths.flights} stroke={C.flight} strokeWidth={1.6} fill="none" strokeLinecap="round" />
          <Path d={paths.endpoints} fill="#fff" />
          <Circle cx={cx} cy={cx} r={r} fill="url(#shade)" pointerEvents="none" />
        </Svg>
      </View>
    </GestureDetector>
  );
}
