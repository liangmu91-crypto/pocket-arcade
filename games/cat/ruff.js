// Extra skin supports at the poll and the base of the throat. Reuse each
// source's bind matrix, so the supports make no change in ordinary poses.
// Quantize *only* vertices with four influences already in use. A free
// lane allows a continuous weight, with no discarded shoulder or jaw data.
export function fitRuff(geo,J,info,add,smooth){
 const P=geo.attributes.position.array,W=geo.attributes.skinWeight.array,I=geo.attributes.skinIndex.array
 const {Head,Chest,Neck}=J
 const groups=[['Nape',Head],['Brisket',Chest],['Ruff',Neck]].map(([name,base])=>{
  const steps=[base]
  for(let i=1;i<=5;i++)steps.push(add(name+i,base))
  return steps
 })
 const {abs,sin,cos}=Math
 const c=cos(info.yaw),s=sin(info.yaw)
 for(let i=0,j=0;i<P.length;i+=3,j+=4){
  const x=P[i],y=P[i+1],z=P[i+2]
  if(x>Chest.bind.x+4||y<Chest.bind.y-10)continue
  const dx=x-Head.bind.x,dz=z-Head.bind.z,h=y-Head.bind.y
  // Exclude all points in front of the jaw hinge and both ear tips.
  const behind=dx*c-dz*s
  const crest=smooth(1.46,4.82,dx)*smooth(-.63,2.84,behind)*smooth(-4.13,-.32,h)*(1-smooth(1.02,4.28,h))
  const bib=smooth(1.38,6.76,Chest.bind.x-x)*smooth(-9.43,-3.47,y-Chest.bind.y)*(1-smooth(-1.81,2.26,y-Chest.bind.y))*(1-smooth(2.36,6.26,abs(z-.31)))
  const throat=smooth(1.96,5.88,Chest.bind.x-x)*smooth(-8.5,-2.91,y-Chest.bind.y)*(1-smooth(-1.8,3.91,y-Chest.bind.y))*(1-smooth(3.2,6.5,abs(z)))
  let spare=-1
  for(let p=j;p<j+4;p++)if(W[p]===0)spare=p
  for(let p=j;p<j+4;p++){
   if(!W[p])continue
   const b=I[p]===Head.index?0:I[p]===Chest.index?1:I[p]===Neck.index?2:-1
   if(b<0)continue
   const f=b===0?crest:b===1?bib:throat
   if(f<.001)continue
   const step=f*5,l=Math.floor(step),part=step-l
   if(spare!==-1&&part>.0001&&part<.9999){
    I[spare]=groups[b][l+1].index;W[spare]=W[p]*part
    I[p]=groups[b][l].index;W[p]-=W[spare]
    spare=-1
   }else I[p]=groups[b][Math.round(step)].index
  }
 }
 return groups
}
export function gatherRuff(actor,k,amount,duel){
 if(!actor.ruff)return
 const crest=[1.24,2.39,2.26,1.87][k]*amount*(.76+.24*duel)
 const bib=[1.23,1.89,1.45,1.29][k]*amount*(.89+.11*duel)
 const throat=[1.14,1.75,1.41,1.31][k]*amount
 const offset=[[.04*crest,crest],[-bib,-.73*bib],[-.69*throat,-1.14*throat]]
 for(let g=0;g<actor.ruff.length;g++){
  const a=actor.ruff[g],anchor=a[0]
  for(let i=1;i<a.length;i++){
   const bone=actor.set(a[i].name,anchor.p,anchor.q),f=i/(a.length-1)
   bone.p.x+=offset[g][0]*f;bone.p.y+=offset[g][1]*f
  }
 }
}

// The far cheek's dark marking used to continue into the calico's white
// bib as a grey seam. Evaluate the transition in the same bind space on
// the skin and on each fibre, independent of viewpoint or head rotation.
export function coatColour(material,k,a){
 if(k===2)return bicolour(material,a)
 if(k!==1)return
 const compile=material.onBeforeCompile,key=material.customProgramCacheKey()
 material.customProgramCacheKey=()=>key+'-calico-bib'
 material.onBeforeCompile=(s,renderer)=>{
  compile(s,renderer)
  const v=a.face.map(x=>x.toFixed(5)).join(',')
  const sn=Math.sin(a.yaw).toFixed(6),cs=Math.cos(a.yaw).toFixed(6)
  const field='varying float whiteBib;\n'
  s.vertexShader=field+s.vertexShader.replace('#include <project_vertex>',`
    vec3 rootOffset=position-vec3(${v});
    float earSide=dot(rootOffset.xz,vec2(-${sn},-${cs}));
    float behind=dot(rootOffset.xz,vec2(${cs},-${sn}));
    whiteBib=smoothstep(.41,2.16,earSide)*smoothstep(1.28,3.32,behind)
        *(1.-smoothstep(5.68,8.78,behind))*smoothstep(1.16,3.4,-rootOffset.y)
        *(1.-smoothstep(9.39,12.59,-rootOffset.y));
    #include <project_vertex>`)
  s.fragmentShader=field+s.fragmentShader.replace('#include <map_fragment>',`
    #include <map_fragment>
    vec3 bib=mix(vec3(.642,.623,.607),diffuseColor.rgb,.15);
    diffuseColor.rgb=mix(diffuseColor.rgb,max(diffuseColor.rgb,bib),whiteBib*.975);`)
 }
}

// Use the same head-space markings on the moving skin and on the hair
// roots. The flank is warm grey, the lower cheeks open into a white bib.
function bicolour(material,a){
 const compile=material.onBeforeCompile,key=material.customProgramCacheKey()
 material.customProgramCacheKey=()=>key+'-bicolour'
 material.onBeforeCompile=(s,renderer)=>{
  compile(s,renderer)
  const v=a.face.map(x=>x.toFixed(5)).join(',')
  const sn=Math.sin(a.yaw).toFixed(6),cs=Math.cos(a.yaw).toFixed(6)
  const field='varying vec4 marking;varying vec2 coatZone;\n'
  s.vertexShader=field+s.vertexShader.replace('#include <project_vertex>',`
    vec3 root=position-vec3(${v});
    float u=dot(root.xz,vec2(${sn},${cs}));
    float h=root.y;
    float d=dot(root.xz,vec2(-${cs},${sn}));
    float edge=abs(u)+.09*sin(8.*u+2.2*h);
    float jaw=smoothstep(1.65,3.7,edge)*(1.-smoothstep(3.3,5.8,d));
    float collar=smoothstep(.85,4.2,-h)*jaw*(1.-smoothstep(-15.5,-7.8,position.x));
    float chinUnder=smoothstep(-5.8,-2.4,h)*(1.-smoothstep(-1.4,-.1,h))*smoothstep(.5,3.4,d)*(1.-smoothstep(2.8,5.2,edge));
    float trailing=smoothstep(3.6,6.8,edge)*smoothstep(-4.8,-1.,d)*(1.-smoothstep(.3,3.1,h));
    float faceArea=smoothstep(.3,2.9,d)*(1.-smoothstep(4.6,6.8,edge));
    float arrow=1.-smoothstep(1.32,1.82,edge+.40*h-.44*max(0.,-h));
    float blaze=faceArea*arrow*smoothstep(-3.1,-1.8,h)*(1.-smoothstep(2.9,3.7,h));
    float ear=smoothstep(2.68,4.7,h)*smoothstep(2.46,3.74,edge);
    float stocking=max(
      smoothstep(2.4,7.4,abs(position.x))*(1.-smoothstep(8.2,17.8,position.y)),
      (1.-smoothstep(13.2,17.4,position.y))*smoothstep(-14.5,-8.5,position.x)*(1.-smoothstep(12.5,17.5,position.x))
    );
    float saddle=smoothstep(-11.,-4.,position.x)*(1.-smoothstep(14.5,19.5,position.x))*smoothstep(16.5,23.5,position.y);
    marking=vec4(max(max(collar,chinUnder*.9),.62*trailing),blaze,ear,stocking);
    coatZone=vec2(saddle,smoothstep(14.5,20.5,position.x)*smoothstep(20.,26.,position.y));
    #include <project_vertex>`)
  s.fragmentShader=field+s.fragmentShader.replace('#include <color_fragment>',`
   #include <color_fragment>
   vec3 milk=vec3(.74,.745,.755);
   float pale=max(max(marking.x,.78*marking.y),marking.w*.58);
   diffuseColor.rgb=mix(diffuseColor.rgb,max(diffuseColor.rgb,milk*.84+.16*diffuseColor.rgb),pale);
   // Harmonize warm beige back saddle into soft cool silvery blue-gray matching mask & tail.
   float lumS=dot(diffuseColor.rgb,vec3(.299,.587,.114));
   vec3 coolSaddle=mix(diffuseColor.rgb,vec3(lumS*.94,lumS*.97,lumS*1.045),.62);
   diffuseColor.rgb=mix(diffuseColor.rgb,coolSaddle,coatZone.x*.75);
   // Cool blue-gray ears (matching Blue Bicolor points, not dark warm brown).
   diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.20,.21,.235)+.38*diffuseColor.rgb,marking.z*.48);
  `)
 }
}
