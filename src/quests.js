// The five-task story that pulls the player across the whole crater.
export const QUESTS=[
  {title:'Speak with Elder Mara',body:'She waits by the village well in Embervale.',where:'Elder Mara',x:-98,z:54},
  {title:'Gather 3 ember shards',body:'Follow the amber ◆: Mirror Lake shore, Lantern Grove and Pilgrim Arch.',x:2,z:66},
  {title:'Light the two beacons',body:'Carry the shards to the West and East Beacons. Press E at each brazier.',x:-58,z:-18},
  {title:'Ring the Sunken Bell',body:'Climb to the bell tower in the north and press E at its door.',x:58,z:-120},
  {title:'The crossing is complete',body:'Embervale wakes. Keep exploring: 7 landmarks and 12 waystones await.',x:58,z:-128},
];
export const DIALOG={
  elderStart:{name:'Elder Mara',text:'Pilgrim, the crater has slept a hundred years and its bell has forgotten our names. Gather three ember shards, light the west and east beacons, then ring the Sunken Bell. Take my stag if your legs tire — press F beside him.'},
  elderLater:{name:'Elder Mara',text:'The Pilgrim Road will carry you. Watch the ◆ on your map, and mind the lake — it slows even a stag.'},
  fisher:{name:'Tam the Fisher',text:'Mirror Lake keeps the warmest water in the crater. Something orange glows on its south shore, if you are shard-hunting.'},
  keeper:{name:'Wren, Grove Keeper',text:'Lantern Grove blooms at dusk. One ember shard fell among the roots last winter. Mind you do not trip on it.'},
  miller:{name:'Old Boro',text:'From Windmill Hill you can see every landmark in Embervale. Best seat in the crater, and I am not sharing.'},
};
