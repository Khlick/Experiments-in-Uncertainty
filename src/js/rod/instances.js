import * as T from 'three';

// Keep the original transforms as animation handles. Only the shared
// instance buffer goes to the renderer. All sources must be direct children.
export function batch(root,objects,geometry,{moving=false,closeUp=null}={}){
  const groups=new Map();
  for(const object of objects){
    if(object.parent!==root)throw Error('Expected local coordinates');
    if(!groups.has(object.material))groups.set(object.material,[]);
    groups.get(object.material).push(object);
  }
  const batches=[];
  for(const [material,parts] of groups){
    const mesh=new T.InstancedMesh(geometry,material,parts.length);
    root.remove(...parts);
    root.add(mesh);
    if(moving){
      mesh.frustumCulled=false;
      mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
    }
    batches.push({mesh,parts});
  }
  function update(detail=false){
    for(const {mesh,parts} of batches){
      if(closeUp)mesh.geometry=detail?closeUp:geometry;
      if(!moving&&mesh.userData.ready)continue;
      mesh.count=0;
      for(const part of parts){
        if(!part.visible)continue;
        part.updateMatrix();
        mesh.setMatrixAt(mesh.count++,part.matrix);
      }
      mesh.instanceMatrix.needsUpdate=true;
      mesh.userData.ready=true;
    }
  }
  update();
  return update;
}
