// Passrule shared rule pool and daily generator.
// Used by BOTH the Worker (server-side validation) and the web page (live feedback).
// Pure JavaScript, no DOM, no network. Same date in = same rules out.
function rng(s){return function(){s|=0;s=s+0x6D2B79F5|0;var t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
var EMO=["🔥","🍕","🎯","🦊","🍔","🌵","🚀","💎","🎲","🐙"],ALT=["Ω","ж","Σ","щ","λ","π","ß","Ж"];
var COUNTRIES=["afghanistan","argentina","australia","austria","belgium","bolivia","brazil","canada","chile","china","colombia","croatia","cuba","denmark","ecuador","egypt","england","ethiopia","finland","france","germany","ghana","greece","haiti","iceland","india","indonesia","iran","iraq","ireland","israel","italy","jamaica","japan","jordan","kenya","korea","kuwait","laos","latvia","lebanon","libya","malaysia","mexico","morocco","nepal","nigeria","norway","oman","pakistan","panama","peru","poland","portugal","qatar","romania","russia","samoa","senegal","serbia","spain","sudan","sweden","switzerland","syria","thailand","tunisia","turkey","uganda","ukraine","uruguay","venezuela","vietnam","yemen","zambia","zimbabwe"];
var MONTHS=["january","february","march","april","may","june","july","august","september","october","november","december"];
var mon=MONTHS[new Date().getUTCMonth()].slice(0,3);
function isPrime(n){if(n<2)return false;for(var i=2;i*i<=n;i++)if(n%i===0)return false;return true}
function findPal(p,m){for(var l=m||4;l<=p.length;l++)for(var i=0;i+l<=p.length;i++){var ok=true;for(var a=i,b=i+l-1;a<b;a++,b--)if(p[a].toLowerCase()!==p[b].toLowerCase()){ok=false;break}if(ok)return[i,l]}return null}
function rx(re,c,p){var o=[],m;while((m=re.exec(p)))o.push([m.index,m.index+m[0].length,c]);return o}
function find(list,c,p){var q=p.toLowerCase();for(var i=0;i<list.length;i++){var k=q.indexOf(list[i]);if(k>-1)return[[k,k+list[i].length,c]]}return[]}
var ANIMALS=["cat","dog","fox","owl","bat","cow","pig","hen","bee","ant","emu","elk","yak","rat","eel","ape","koala","zebra","panda","tiger","otter"],COLORS=["red","blue","green","pink","gold","gray","teal","tan","black","white","lime","navy","plum"],FRUITS=["apple","kiwi","pear","fig","mango","grape","lemon","peach","melon","cherry","banana","berry"],DRINKS=["cola","pepsi","fanta","sprite","tea","coffee","milk","juice","soda","water","mocha","latte"],PLANETS=["mercury","venus","earth","mars","jupiter","saturn","uranus","neptune","pluto"];
function pk(r,a){return a[Math.floor(r()*a.length)]}
function runAt(p,N){var q=p.toLowerCase();for(var i=0;i+N<=q.length;i++){var c=q.charCodeAt(i),ok=c>=97&&c<=123-N;for(var j=1;ok&&j<N;j++)ok=q.charCodeAt(i+j)===c+j;if(ok)return i}return-1}
function cat(id,tier,label,words){return{id:id,tier:tier,mk:function(r){var ex=words.slice().sort(function(){return r()-.5}).slice(0,3).join(", ");return{t:"Include "+label+".",s:"Like "+ex+"… or any other. It can overlap with other words.",n:"Category conquered.",f:function(p){return find(words,"c",p).length>0},h:function(p){return find(words,"c",p)},w:pk(r,words)}}}}
function alpha(id,tier,N){return{id:id,tier:tier,mk:function(r){var s=97+Math.floor(r()*(27-N)),w="";for(var i=0;i<N;i++)w+=String.fromCharCode(s+i);return{t:"Include "+N+" letters in alphabetical order, back to back.",s:"Like “"+w+"”. Any run of consecutive letters works.",n:"A to… well, you know.",f:function(p){return runAt(p,N)>-1},h:function(p){var i=runAt(p,N);return i<0?[]:[[i,i+N,"p"]]},w:w}}}}
var T=[
 {id:"minlen",tier:1,mk:function(r,x){var N=x.minN;return{t:"Your password must be at least "+N+" characters long.",n:"Long enough. Barely.",f:function(p){return p.length>=N},h:function(){return[]},ord:2}}},
 {id:"digit",tier:1,mk:function(){return{t:"Include a digit.",n:"Counting on you.",f:function(p){return /\d/.test(p)},h:function(p){return rx(/\d/g,"d",p)},w:"1"}}},
 {id:"special",tier:1,mk:function(){return{t:"Include a special character.",s:"Anything that isn’t a letter, digit or space.",n:"Spicy.",f:function(p){return /[^\p{L}\p{N}\s]/u.test(p)},h:function(p){return rx(/[^\p{L}\p{N}\s]/gu,"s",p)},w:"!"}}},
 {id:"upper",tier:1,mk:function(){return{t:"Include an uppercase letter.",n:"Capital idea.",f:function(p){return /\p{Lu}/u.test(p)},h:function(p){return rx(/\p{Lu}/gu,"u",p)},w:"A"}}},
 cat("colors",2,"a color",COLORS),cat("animals",2,"an animal",ANIMALS),
 {id:"mindigits",tier:2,mk:function(r){var N=2+Math.floor(r()*3);return{t:"Include at least "+N+" digits.",n:"Numbers go brrr.",f:function(p){return(p.match(/\d/g)||[]).length>=N},h:function(p){return rx(/\d/g,"d",p)},w:"1".repeat(N)}}},
 alpha("alpha3",2,3),
 {id:"repeat3",tier:2,mk:function(r){return{t:"Include the same character three times in a row.",s:"Like “aaa” or “777”.",n:"Echo echo echo.",f:function(p){return /(.)\1\1/su.test(p)},h:function(p){return rx(/(.)\1\1/gsu,"p",p)},w:pk(r,["m","n","o","q"]).repeat(3)}}},
 cat("countries",3,"the name of a country",COUNTRIES),cat("fruits",3,"a fruit",FRUITS),cat("drinks",3,"a drink",DRINKS),
 {id:"digitsum",tier:3,mk:function(r){var N=16+Math.floor(r()*15);return{t:"Your digits must add up to exactly "+N+".",n:"Math, but make it a password.",N:N,f:function(p){var s=0;(p.match(/\d/g)||[]).forEach(function(d){s+=+d});return s===N},h:function(p){return rx(/\d/g,"d",p)},fix:function(pw){var s=0;(pw.match(/\d/g)||[]).forEach(function(d){s+=+d});var rem=N-s,o="";if(rem<0)return"";while(rem>9){o+="9";rem-=9}return o+(rem||"")}}}},
 {id:"nonlatin",tier:3,mk:function(r){return{t:"Include a letter from a different alphabet.",s:"Greek, Cyrillic, Arabic, Hangul, kanji… anything that isn’t Latin.",n:"Very international.",f:function(p){return /(?!\p{Script=Latin})\p{L}/u.test(p)},h:function(p){return rx(/(?!\p{Script=Latin})\p{L}/gu,"n",p)},w:pk(r,ALT)}}},
 {id:"month",tier:3,mk:function(r,x){return{t:"Include the first three letters of this month.",s:"This month is “"+x.mon+"”. Any capitalization.",n:"Calendar-aware. Nice.",f:function(p){return p.toLowerCase().indexOf(x.mon)>-1},h:function(p){return find([x.mon],"m",p)},w:x.mo}}},
 cat("planets",4,"a planet",PLANETS),
 {id:"emoji",tier:4,mk:function(r){return{t:"Include an emoji.",n:"Peak communication.",f:function(p){return /\p{Extended_Pictographic}/u.test(p)},h:function(p){return rx(/\p{Extended_Pictographic}/gu,"e",p)},w:pk(r,EMO)}}},
 {id:"pal4",tier:4,mk:function(r){var a=pk(r,["x","q","k","w"]),b=pk(r,["m","t","p","j"]);return{t:"Include a palindrome of at least 4 characters.",s:"Like “abba” or “1221”.",n:"Same energy backwards and forwards.",f:function(p){return!!findPal(p,4)},h:function(p){var q=findPal(p,4);return q?[[q[0],q[0]+q[1],"p"]]:[]},w:a+b+b+a}}},
 {id:"year",tier:4,mk:function(r){return{t:"Include a year between 1900 and 2099.",s:"Four digits in a row, like 1987 or 2045.",n:"Time traveler.",f:function(p){return /(19|20)\d\d/.test(p)},h:function(p){return rx(/(19|20)\d\d/g,"d",p)},w:"200"+Math.floor(r()*10)}}},
 alpha("alpha4",4,4),
 {id:"emoji2",tier:5,mk:function(r){var a=Math.floor(r()*5);return{t:"Include two different emoji.",n:"Double the fun.",f:function(p){return new Set(p.match(/\p{Extended_Pictographic}/gu)||[]).size>=2},h:function(p){return rx(/\p{Extended_Pictographic}/gu,"e",p)},w:EMO[a]+EMO[a+5]}}},
 {id:"pal5",tier:5,mk:function(r){var a=pk(r,["x","q","k"]),b=pk(r,["m","t","p"]),c=pk(r,["j","v","z"]);return{t:"Include a palindrome of at least 5 characters.",s:"Like “level” or “12321”.",n:"Mirror, mirror.",f:function(p){return!!findPal(p,5)},h:function(p){var q=findPal(p,5);return q?[[q[0],q[0]+q[1],"p"]]:[]},w:a+b+c+b+a}}},
 {id:"prime",tier:5,group:"len",mk:function(){return{t:"The total length must be a prime number.",s:"Counted in UTF-16 units, so emoji count as 2.",n:"Prime. Of course it’s prime.",f:function(p){return isPrime(p.length)},h:function(){return[]},ord:2}}},
 {id:"div",tier:5,group:"len",mk:function(r){var N=3+Math.floor(r()*5);return{t:"The total length must be a multiple of "+N+".",s:"Counted in UTF-16 units, so emoji count as 2.",n:"Divisible. Respectable.",f:function(p){return p.length%N===0},h:function(){return[]},ord:2}}}
];
var DAYS=["mon","tue","wed","thu","fri","sat","sun"],NUMS=["one","two","three","four","five","six","seven","eight","nine","ten"],CHESS=["king","queen","rook","bishop","knight","pawn"],LANGS=["python","java","rust","ruby","perl","swift","kotlin","lua","dart","scala","php"],GREEK=["alpha","beta","gamma","delta","omega","sigma","theta","kappa","lambda","zeta","epsilon"],CAPS=["paris","rome","tokyo","cairo","lima","oslo","bern","riga","doha","kyiv","dublin","madrid","athens","seoul","hanoi","quito"],
POKE=["turtwig","grotle","torterra","chimchar","monferno","infernape","piplup","prinplup","empoleon","starly","staravia","staraptor","bidoof","bibarel","kricketot","kricketune","shinx","luxio","luxray","budew","roserade","cranidos","shieldon","burmy","wormadam","mothim","combee","vespiquen","pachirisu","buizel","floatzel","cherubi","cherrim","shellos","gastrodon","ambipom","drifloon","drifblim","buneary","lopunny","mismagius","honchkrow","glameow","purugly","chingling","stunky","skuntank","bronzor","bronzong","bonsly","happiny","chatot","spiritomb","gible","gabite","garchomp","munchlax","riolu","lucario","hippopotas","hippowdon","skorupi","drapion","croagunk","toxicroak","carnivine","finneon","lumineon","mantyke","snover","abomasnow","weavile","magnezone","lickilicky","rhyperior","tangrowth","electivire","magmortar","togekiss","yanmega","leafeon","glaceon","gliscor","mamoswine","gallade","probopass","dusknoir","froslass","rotom","uxie","mesprit","azelf","dialga","palkia","heatran","regigigas","giratina","cresselia","phione","manaphy","darkrai","shaymin","arceus"];
var IMG_M64="/img/m64.jpg";
function riddle(id,tier,label,list){return{id:id,tier:tier,mk:function(r){var q=pk(r,list),A=q[1];return{t:label,big:q[0],s:"Any common name or abbreviation works.",n:"Big brain.",ans:A,f:function(p){return find(A,"c",p).length>0},h:function(p){return find(A,"c",p)},w:A[0]}}}}
T=T.concat([
 cat("days",2,"a day of the week (abbreviation is fine)",DAYS),cat("numwords",2,"a number spelled out in English, from one to ten",NUMS),cat("chess",2,"a chess piece",CHESS),
 cat("langs",3,"a programming language",LANGS),cat("greek",3,"a Greek letter, spelled out",GREEK),
 riddle("movies",3,"Include the name of the movie these emoji describe.",[["🚢🧊💔",["titanic"]],["🦁👑",["lionking"]],["💍🌋🧙",["lordoftherings","lotr"]],["🦈🏖️😱",["jaws"]],["🤖🗑️🌱",["walle"]],["👻🚫",["ghostbusters"]],["🧊👸⛄",["frozen"]],["🐠🔍",["findingnemo","nemo"]],["🎅🏠👦",["homealone"]],["🐀👨‍🍳",["ratatouille"]]]),
 riddle("games",3,"Include the name of the video game these emoji describe.",[["⛏️🧱🧟",["minecraft"]],["🧱⬇️",["tetris"]],["🟡👻🍒",["pacman"]],["🐦🟩",["flappybird","flappy"]]]),
 cat("capitals",4,"a world capital city",CAPS),
 {id:"noble",tier:4,mk:function(r){return{t:"Include the symbol of a noble gas.",s:"Capitalization matters: uppercase first letter, lowercase second.",n:"Periodic table flex.",f:function(p){return /He|Ne|Ar|Kr|Xe|Rn/.test(p)},h:function(p){return rx(/He|Ne|Ar|Kr|Xe|Rn/g,"c",p)},w:pk(r,["He","Ne","Ar","Kr","Xe","Rn"])}}},
 {id:"imggame",tier:4,mk:function(){var A=["supermario64","mario64","sm64","m64"];return{t:"Include the name of this game.",img:IMG_M64,s:"Any common name or abbreviation works.",n:"It’s-a me!",ans:A,f:function(p){return find(A,"c",p).length>0},h:function(p){return find(A,"c",p)},w:"m64"}}},
 {id:"exactE",tier:5,mk:function(r){var N=3+Math.floor(r()*4);return{t:"Your password must contain exactly "+N+" letter e’s.",s:"Capital E counts too.",n:"E for effort.",f:function(p){return(p.match(/e/gi)||[]).length===N},h:function(p){return rx(/e/gi,"e",p)},fix:function(pw){var c=(pw.match(/e/gi)||[]).length;return c<=N?"e".repeat(N-c):""}}}},
 {id:"caps",tier:5,mk:function(){return{t:"Every capital letter must sit in the first half of your password.",s:"Lowercase letters and everything else can go anywhere.",n:"Top-heavy.",f:function(p){var re=/\p{Lu}/gu,m;while((m=re.exec(p)))if(m.index>=p.length/2)return false;return true},h:function(p){return rx(/\p{Lu}/gu,"u",p)},ord:2}}},
 cat("pokemon4",5,"a Gen 4 Pokémon",POKE)
]);
function trivia(id,tier,list){return{id:id,tier:tier,mk:function(r){var q=pk(r,list),A=q[1];return{t:"Include "+q[0]+".",s:"Any common spelling works. It can overlap with other words.",n:"Quiz champion.",ans:A,f:function(p){return find(A,"c",p).length>0},h:function(p){return find(A,"c",p)},w:A[0]}}}}
function edge(id,tier,grp,t,re,key,piece,cls){var o={id:id,tier:tier,group:grp,mk:function(){var x={t:t,n:"Edge case.",f:function(p){return re.test(p)},h:function(p){return re.test(p)?(key==="pre"?[[0,1,cls]]:[[p.length-1,p.length,cls]]):[]}};x[key]=piece;return x}};return o}
T=T.concat([
 {id:"lower",tier:1,mk:function(){return{t:"Include a lowercase letter.",n:"Small but mighty.",f:function(p){return /\p{Ll}/u.test(p)},h:function(p){return rx(/\p{Ll}/gu,"m",p)},w:"a"}}},
 {id:"space",tier:2,mk:function(){return{t:"Include a space.",s:"Yes, really.",n:"Spaced out.",f:function(p){return p.indexOf(" ")>-1},h:function(p){return rx(/ /g,"p",p)},w:" "}}},
 cat("shapes",2,"a shape",["circle","square","triangle","oval","star","heart","cube","cone","sphere","diamond"]),
 cat("body",2,"a body part",["arm","leg","knee","toe","eye","ear","nose","hand","foot","chin","hip","lip","elbow","thumb"]),
 cat("instruments",2,"a musical instrument",["piano","drum","flute","harp","tuba","oboe","cello","viola","banjo","organ","guitar","violin"]),
 cat("vehicles",2,"a vehicle",["car","bus","bike","train","plane","boat","tram","van","truck","jet","ship","taxi"]),
 cat("weather",2,"a weather word",["rain","snow","wind","fog","hail","storm","cloud","sleet","frost","breeze"]),
 cat("directions",2,"a compass direction",["north","south","east","west"]),
 riddle("things",2,"Include the name of this thing.",[["🐘",["elephant"]],["🦒",["giraffe"]],["🦆",["duck"]],["🐧",["penguin"]],["🌋",["volcano"]],["🍄",["mushroom"]],["🌵",["cactus"]],["🦔",["hedgehog"]],["🍌",["banana"]],["🚀",["rocket"]]]),
 cat("dogs",3,"a dog breed",["poodle","beagle","husky","corgi","pug","boxer","collie","dachshund","bulldog","terrier"]),
 cat("veggies",3,"a vegetable",["carrot","potato","onion","pea","corn","kale","leek","beet","yam","celery","turnip","radish"]),
 cat("cars",3,"a car brand",["ford","audi","bmw","kia","honda","tesla","fiat","mazda","volvo","toyota","subaru","jeep"]),
 cat("trees",3,"a tree",["oak","pine","elm","birch","maple","palm","cedar","willow","ash","fir","beech","aspen"]),
 cat("metals",3,"a metal or element name",["iron","gold","silver","copper","zinc","tin","lead","nickel","lithium","neon","helium","carbon"]),
 cat("currency",3,"a currency",["dollar","euro","yen","peso","pound","rupee","franc","krona","won","dinar","rand"]),
 cat("scientists",3,"a famous scientist’s surname",["newton","einstein","curie","darwin","tesla","galileo","hawking","turing","pasteur","bohr"]),
 cat("cheese",3,"a cheese",["brie","cheddar","gouda","feta","swiss","edam","mozzarella","parmesan","havarti","gruyere"]),
 trivia("trivia3",3,[["the largest planet",["jupiter"]],["the longest river in Africa",["nile"]],["the fastest land animal",["cheetah"]],["the capital of Australia",["canberra"]],["the tallest mountain on Earth",["everest"]],["the painter of the Mona Lisa (surname or first name)",["davinci","leonardo"]],["the hardest natural substance",["diamond"]],["the author of Romeo and Juliet",["shakespeare"]],["the largest ocean",["pacific"]]]),
 trivia("nums3",3,[["the number of days in a leap year",["366"]],["the number of keys on a standard piano",["88"]],["the number of squares on a chessboard",["64"]],["the boiling point of water in °C",["100"]],["the year the Titanic sank",["1912"]]]),
 {id:"today",tier:3,mk:function(r,x){var d=""+x.dd;return{t:"Include the day of the month.",s:"For this puzzle it’s "+d+".",n:"Calendar nerd.",f:function(p){return p.indexOf(d)>-1},h:function(p){return find([d],"d",p)},w:d}}},
 edge("startdigit",3,"start","Your password must start with a digit.",/^\d/,"pre","1","d"),
 edge("startupper",3,"start","Your password must start with an uppercase letter.",/^\p{Lu}/u,"pre","A","u"),
 riddle("idioms",4,"Include the saying these emoji describe.",[["🐱🐶🌧️",["catsanddogs"]],["🍰🥧",["pieceofcake"]],["🧊💥",["breaktheice"]],["🐘🏠",["elephantintheroom"]],["🌙🔵",["bluemoon","onceinabluemoon"]]]),
 trivia("trivia4",4,[["the largest moon of Saturn",["titan"]],["the author of 1984 (surname)",["orwell"]],["the capital of Kazakhstan",["astana"]],["the 16th US president (surname)",["lincoln"]],["the smallest country in the world",["vatican"]],["the inventor of the telephone (surname)",["bell"]],["the only mammal that can truly fly",["bat"]],["the first element on the periodic table",["hydrogen"]],["the capital of Canada",["ottawa"]]]),
 {id:"stutter",tier:4,mk:function(){return{t:"Include the same 3 characters twice in a row.",s:"Like “abcabc” or “!?!!?!”.",n:"Stutter stutter.",f:function(p){return /(.{3})\1/su.test(p)},h:function(p){return rx(/(.{3})\1/gsu,"p",p)},w:"xyzxyz"}}},
 {id:"variety",tier:4,mk:function(r){var N=9+Math.floor(r()*4);return{t:"Include at least "+N+" different letters.",s:"Capitals and lowercase count as the same letter.",n:"Wide vocabulary.",f:function(p){return new Set(p.toLowerCase().match(/\p{L}/gu)||[]).size>=N},h:function(){return[]},w:"abcdefghijkl".slice(0,N)}}},
 edge("endspecial",4,"end","Your password must end with a special character.",/[^\p{L}\p{N}\s]$/u,"suf","!","s"),
 edge("enddigit",4,"end","Your password must end with a digit.",/\d$/,"suf","0","d"),
 {id:"exactCaps",tier:5,mk:function(r){var N=2+Math.floor(r()*2);return{t:"Your password must contain exactly "+N+" capital letters.",s:"Not one more, not one fewer.",n:"Counted and verified.",f:function(p){return(p.match(/\p{Lu}/gu)||[]).length===N},h:function(p){return rx(/\p{Lu}/gu,"u",p)},fix:function(pw){var c=(pw.match(/\p{Lu}/gu)||[]).length;return c<=N?"Q".repeat(N-c):""}}}},
 trivia("trivia5",5,[["the element with atomic number 79",["gold"]],["the 7th planet from the sun",["uranus"]],["the year the first iPhone launched",["2007"]],["the number of bones in an adult human body",["206"]],["the Greek god of the sea",["poseidon"]],["the author of Don Quixote (surname)",["cervantes"]],["the largest desert on Earth",["antarctica"]]])
]);
var SLOTS=[1,1,2,2,3,3,4,4,5,5],DAYC={};
function hashS(s){var h=2166136261;for(var i=0;i<s.length;i++)h=Math.imul(h^s.charCodeAt(i),16777619);return h>>>0}
function build(key,att){var r=rng(hashS(key+"#"+att)),dt=/^\d{4}-/.test(key)?new Date(key):new Date(),m3=MONTHS[dt.getUTCMonth()].slice(0,3),x={mon:m3,mo:m3[0].toUpperCase()+m3.slice(1),dd:dt.getUTCDate(),minN:5},used={},grp={},rules=[];
 SLOTS.forEach(function(tier,si){var c=T.filter(function(q){return q.tier===tier&&!used[q.id]&&!(q.group&&grp[q.group])}),tp=si===0?T[0]:pk(r,c);used[tp.id]=1;if(tp.group)grp[tp.group]=1;var ru=tp.mk(r,x);ru.id=tp.id;ru.tier=tier;rules.push(ru)});
 var pw="";rules.forEach(function(q){if(q.w)pw+=q.w});
 rules.forEach(function(q){if(q.pre)pw=q.pre+pw});rules.forEach(function(q){if(q.fix)pw+=q.fix(pw)});
 var suf="";rules.forEach(function(q){if(q.suf)suf+=q.suf});var pads=rules.filter(function(q){return q.ord===2});for(var i=0;i<200&&!pads.every(function(q){return q.f(pw+suf)});i++)pw+="x";pw+=suf;
 return{rules:rules,ref:pw,ok:rules.every(function(q){return q.f(pw)})}}
function generateDay(key){if(DAYC[key])return DAYC[key];var b;for(var a=0;a<60;a++){b=build(key,a);b.attempts=a+1;if(b.ok)break}return DAYC[key]=b}

export{generateDay,build,T,SLOTS,IMG_M64};
