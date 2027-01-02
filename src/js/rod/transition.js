import * as T from 'three';

// Retain only the departing view on the GPU. The incoming scene is live.
// The two scenes use different physical units, so meet at a screen landmark.
export function scaleTransition(renderer,scene,camera,anchor,inward){
  const size=renderer.getDrawingBufferSize(new T.Vector2());
  const buffer=new T.WebGLRenderTarget(size.x,size.y);
  renderer.setRenderTarget(buffer);
  renderer.render(scene,camera);
  renderer.setRenderTarget(null);
  const pivot=anchor.project(camera);
  const overlay=new T.Scene();
  const flat=new T.OrthographicCamera(-1,1,1,-1,0,2);
  flat.position.z=1;
  const plane=new T.Mesh(new T.PlaneGeometry(2,2),new T.MeshBasicMaterial({
    map:buffer.texture,depthTest:false,depthWrite:false,transparent:true
  }));
  // Fade the live view underneath even where the old scene is transparent.
  const mask=new T.Mesh(plane.geometry,new T.MeshBasicMaterial({
    transparent:true,depthTest:false,depthWrite:false,
    blending:T.CustomBlending,blendSrc:T.ZeroFactor,blendDst:T.OneMinusSrcAlphaFactor
  }));
  mask.renderOrder=-1;
  overlay.add(mask,plane);
  const fade=renderer.domElement.parentElement.querySelector('svg').animate(
    [{opacity:0},{opacity:0,offset:.55},{opacity:1}],{duration:820});
  return {
    draw(v){
      const scale=inward?1+1.65*v:1-.36*v;
      plane.scale.setScalar(scale);
      const shift=(scale-1+v);
      plane.position.set(-pivot.x*shift,-pivot.y*shift,0);
      mask.material.opacity=1-v;
      plane.material.opacity=1-v;
      renderer.autoClear=false;
      renderer.render(overlay,flat);
      renderer.autoClear=true;
    },
    dispose(){
      fade.cancel();
      mask.material.dispose();plane.geometry.dispose();plane.material.dispose();buffer.dispose();
    }
  };
}
