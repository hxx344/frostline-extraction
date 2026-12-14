import * as T from 'three'

// Small-radius contact shadow pass. Reconstruct camera-space positions from
// the depth buffer so that even moving props sit naturally in the scene.
export class Optics {
  constructor() {
    this.target = new T.WebGLRenderTarget(1, 1, {
      samples: 4,
      depthTexture: new T.DepthTexture(1, 1),
      type: T.UnsignedByteType,
      colorSpace: T.SRGBColorSpace,
      generateMipmaps: true,
      minFilter: T.LinearMipmapLinearFilter,
    })
    this.screen = new T.Scene()
    this.camera = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1)
    const uniforms = (this.uniforms = {
      picture: { value: this.target.texture },
      depths: { value: this.target.depthTexture },
      inv: { value: new T.Matrix4() },
      pix: { value: new T.Vector2() },
      clock: { value: 0 },
    })
    const mat = new T.ShaderMaterial({
      depthTest: false,
      depthWrite: false,
      uniforms,
      vertexShader: `varying vec2 st;
        void main(){st=uv;gl_Position=vec4(position.xy,0.,1.);}`,
      fragmentShader: `
      varying vec2 st;
      uniform sampler2D picture;
      uniform sampler2D depths;
      uniform mat4 inv;
      uniform vec2 pix;
      uniform float clock;
      vec3 positionAt(vec2 uv){
        float z=texture2D(depths,uv).r;
        vec4 p=inv*vec4(uv*2.-1.,z*2.-1.,1.);
        return p.xyz/p.w;
      }
      float random(vec2 p){
        return fract(52.982*fract(dot(p,vec2(.06711056,.00583715))));
      }
      float contact(vec3 p){
        vec3 dx=positionAt(st+vec2(pix.x,0.))-p;
        vec3 dx2=p-positionAt(st-vec2(pix.x,0.));
        vec3 dy=positionAt(st+vec2(0.,pix.y))-p;
        vec3 dy2=p-positionAt(st-vec2(0.,pix.y));
        vec3 n=normalize(cross(abs(dx.z)<abs(dx2.z)?dx:dx2,abs(dy.z)<abs(dy2.z)?dy:dy2));
        float angle=6.283185*random(gl_FragCoord.xy);
        vec2 stepDir=vec2(cos(angle),sin(angle));
        vec2 reach=vec2(pix.x/pix.y,1.)*clamp(.36/-p.z,.008,.09);
        float sum=0.;
        for(int i=0;i<14;i++){
          stepDir=mat2(-.737,.676,-.676,-.737)*stepDir;
          vec3 diff=positionAt(st+stepDir*reach*(float(i)+1.)/14.)-p;
          float d=length(diff);
          sum+=max(0.,dot(n,diff)/max(.001,d)-.105)*(1.-smoothstep(.05,1.28,d));
        }
        return 1.-min(.71,sum*.205);
      }
      void main(){
        vec3 px=texture2D(picture,st).rgb;
        vec3 p=positionAt(st);
        if(p.z> -49.)px*=contact(p);
        vec3 bl=textureLod(picture,st,3.).rgb*.5+textureLod(picture,st,5.).rgb*.5;
        vec3 light=max(vec3(0.),bl-.34);
        px+=light*vec3(.39,.43,.48);
        float l=dot(px,vec3(.23,.66,.11));
        px=mix(vec3(l),px,1.12);
        px=pow(max(px,vec3(0.)),vec3(.976,.977,.969));
        float grain=random(gl_FragCoord.xy+floor(clock*22.))-.5;
        px+=vec3(.007,.011,.016)*(1.-l)+grain*.013;
        gl_FragColor=vec4(px,1.);
        #include <colorspace_fragment>
      }`,
    })
    this.screen.add(new T.Mesh(new T.PlaneGeometry(2, 2), mat))
  }
  render(renderer, scene, cam, t) {
    const { width, height } = renderer.domElement
    this.target.setSize(width, height)
    this.uniforms.pix.value.set(1 / width, 1 / height)
    this.uniforms.inv.value.copy(cam.projectionMatrixInverse)
    this.uniforms.clock.value = t
    renderer.setRenderTarget(this.target)
    renderer.clear()
    renderer.render(scene, cam)
    renderer.setRenderTarget(null)
    renderer.clear()
    renderer.render(this.screen, this.camera)
  }
}
