// Renderer, light and a light-weight post chain (MSAA → quarter-res glow → grade, vignette, ACES): made for long films on software GL.
import * as THREE from 'three';
import { RGBELoader } from 'three/addons/loaders/RGBELoader.js';
import { FullScreenQuad } from 'three/addons/postprocessing/Pass.js';
export const W = 1920, H = 1080;
export async function makeEngine(Q) {
  const SS = Number(Q.get('ss') || 1), sm = Number(Q.get('sm') || 2048);
  const renderer = new THREE.WebGLRenderer({ antialias: false, preserveDrawingBuffer: true });
  renderer.setPixelRatio(1); renderer.setSize(W, H); renderer.toneMapping = THREE.NoToneMapping; renderer.outputColorSpace = THREE.LinearSRGBColorSpace;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  document.getElementById('stage').appendChild(renderer.domElement);
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(26, W / H, 20, 6000);
  const hdr = await new RGBELoader().loadAsync('/core/assets/polyhaven/photo_studio_loft_hall_2k.hdr');
  hdr.mapping = THREE.EquirectangularReflectionMapping;
  scene.environment = new THREE.PMREMGenerator(renderer).fromEquirectangular(hdr).texture;
  scene.environmentIntensity = .5; scene.environmentRotation = new THREE.Euler(0, 1.9, 0);
  const key = new THREE.DirectionalLight('#fff1e2', 2.1); key.castShadow = true; key.shadow.mapSize.set(sm, sm);
  key.shadow.bias = -.0004; key.shadow.normalBias = .3; key.shadow.radius = 4; scene.add(key, key.target);
  const rim = new THREE.DirectionalLight('#cfe0ff', 1.35), fill = new THREE.DirectionalLight('#dfe6f2', .45); scene.add(rim, rim.target, fill, fill.target);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(6000, 6000), new THREE.ShadowMaterial({ color: '#000', opacity: .45 }));
  floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; scene.add(floor);
  const rt = new THREE.WebGLRenderTarget(W * SS, H * SS, { samples: 4, type: THREE.HalfFloatType });
  const q1 = new THREE.WebGLRenderTarget(W / 4, H / 4, { type: THREE.HalfFloatType }), q2 = q1.clone();
  const vs = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy,0.,1.); }';
  const mk = (u, fs) => new FullScreenQuad(new THREE.ShaderMaterial({ uniforms: u, vertexShader: vs, fragmentShader: fs, depthTest: false, depthWrite: false }));
  const ext = mk({ t: { value: rt.texture } }, `varying vec2 vUv; uniform sampler2D t; void main(){ vec2 p = 1./vec2(${W}.,${H}.); vec3 c = vec3(0.); float a = 0.;
    for (int i=0;i<4;i++){ vec2 o = vec2(i==0||i==2?-1.:1., i<2?-1.:1.)*p; vec4 s = texture2D(t, vUv+o); c += min(s.rgb, vec3(6.))*s.a; }
    c *= .25; float l = max(c.r,max(c.g,c.b)); gl_FragColor = vec4(c*smoothstep(1.5,3.2,l),1.); }`);
  const blur = mk({ t: { value: null }, d: { value: new THREE.Vector2() } }, `varying vec2 vUv; uniform sampler2D t; uniform vec2 d; void main(){ vec3 c = vec3(0.); float w = 0.;
    for (int i=-7;i<=7;i++){ float g = exp(-float(i*i)/20.); c += texture2D(t, vUv+d*float(i)).rgb*g; w += g; } gl_FragColor = vec4(c/w,1.); }`);
  const out = mk({ t: { value: rt.texture }, b: { value: q1.texture }, fade: { value: 1 }, dim: { value: 1 } }, `varying vec2 vUv; uniform sampler2D t,b; uniform float fade,dim;
    vec3 aces(vec3 x){ return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.); }
    float hash(vec2 p){ return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453); }
    void main(){ vec4 s = texture2D(t,vUv); vec2 q = (vUv-vec2(.5,.565))*vec2(1.72,1.); float r = length(q);
      vec3 bg = mix(vec3(.0225,.024,.0275), vec3(.0035,.0037,.0043), smoothstep(0.,.95,r));
      vec3 c = s.rgb*dim + bg*(1.-s.a); c += texture2D(b,vUv).rgb*.55*dim;
      vec2 d = vUv-.5; d.x*=1.25; c *= (1.-.3*smoothstep(.3,.9,length(d)))*fade;
      c = aces(c*.82); c = mix(c*12.92, 1.055*pow(max(c,vec3(1e-5)),vec3(1./2.4))-.055, step(.0031308,c));
      gl_FragColor = vec4(c + (hash(gl_FragCoord.xy)-.5)/255., 1.); }`);
  const shoot = () => {
    renderer.setClearColor(0, 0); renderer.setRenderTarget(rt); renderer.clear(); renderer.render(scene, camera);
    renderer.setRenderTarget(q1); ext.render(renderer);
    for (let i = 0; i < 2; i++) { const s = i ? 2.2 : 1; blur.material.uniforms.t.value = q1.texture; blur.material.uniforms.d.value.set(s * 4 / W, 0); renderer.setRenderTarget(q2); blur.render(renderer); blur.material.uniforms.t.value = q2.texture; blur.material.uniforms.d.value.set(0, s * 4 / H); renderer.setRenderTarget(q1); blur.render(renderer); }
    renderer.setRenderTarget(null); out.render(renderer);
  };
  // light rig follows the camera's azimuth; size = extent of what must cast shadows
  const rig = (eye, tgt, size) => {
    const az = Math.atan2(eye.x - tgt.x, eye.z - tgt.z), R = size * 3, put = (l, a, h, r) => { l.position.set(tgt.x + r * Math.sin(a), tgt.y + h, tgt.z + r * Math.cos(a)); l.target.position.copy(tgt); l.target.updateMatrixWorld(); };
    put(key, az - .75, R * .95, R); put(rim, az + 2.6, R * .7, R); put(fill, az + .8, R * .1, R);
    Object.assign(key.shadow.camera, { left: -size, right: size, top: size, bottom: -size, near: 10, far: R * 3.4 }); key.shadow.camera.updateProjectionMatrix();
  };
  return { renderer, scene, camera, shoot, rig, floor, key, rim, fill, post: out.material.uniforms };
}
