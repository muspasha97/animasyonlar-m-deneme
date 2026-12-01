import React, {useLayoutEffect} from 'react';
import {useThree} from '@react-three/fiber';
import * as THREE from 'three';
import {V3} from './space';

// Full-frame equivalent focal length (mm) -> vertical FOV in degrees (24 mm sensor height).
export const fovFromMm = (mm: number) => (2 * Math.atan(12 / mm) * 180) / Math.PI;

// Sets the default camera every frame from props (no useFrame: Remotion drives time).
export const CameraRig: React.FC<{pos: V3; look: V3; mm?: number; roll?: number}> = ({pos, look, mm = 35, roll = 0}) => {
  const camera = useThree((s) => s.camera) as THREE.PerspectiveCamera;
  useLayoutEffect(() => {
    camera.position.set(...pos);
    camera.up.set(Math.sin(roll), Math.cos(roll), 0);
    camera.lookAt(...look);
    camera.fov = fovFromMm(mm);
    camera.near = 0.03;
    camera.far = 60;
    camera.updateProjectionMatrix();
  });
  return null;
};

// Smooth Catmull-Rom path through brief points (no corners), sampled by 0..1.
export const makePath = (pts: V3[]) => {
  const curve = new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p)), false, 'centripetal');
  return (u: number): V3 => {
    const v = curve.getPointAt(Math.min(1, Math.max(0, u)));
    return [v.x, v.y, v.z];
  };
};
