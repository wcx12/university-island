// Same two sockets on the grill roof. The flues rise above the eaves so
// the pair can be found through the strings of lanterns from the street.
export const ventCaps=[-3.38,-1.54].map(x=>({x,y:5.80,z:-1.95}));

export function addRoofVents({box,cyl},shop){
  for(const [index,{x,y,z}] of ventCaps.entries()){
    const slate='#595950',copper=index?'#a27555':'#a87c5a';
    box(shop,x,4.19,z,.88,.16,.79,'#5e665f');
    cyl(shop,x,4.35,z,.28,.36,.19,'#80664f',12);
    cyl(shop,x,4.88,z,.235,.28,.92,index?'#a69177':'#ac987c',14);
    for(const [h,r] of [[4.48,.286],[5.23,.25]])cyl(shop,x,h,z,r,r,.05,'#685b4b',14);
    cyl(shop,x,5.34,z,.283,.244,.1,copper,14);
    // Dark recess, four riveted straps and a folded lip beneath the cap.
    cyl(shop,x,5.526,z,.185,.20,.31,'#4f4840',12);
    for(let i=0;i<4;i++){
      const a=.38+Math.PI*i/2;
      box(shop,x+.235*Math.cos(a),5.54,z+.235*Math.sin(a),.04,.31,.045,'#897059',-a);
    }
    cyl(shop,x,y-.105,z,.43,.422,.052,slate,16);
    cyl(shop,x,y-.073,z,.421,.433,.031,'#c3a27b',16);
    cyl(shop,x,y+.027,z,.137,.42,.18,copper,16);
    cyl(shop,x,y+.131,z,.094,.141,.035,'#8d7052',12);
  }
}
