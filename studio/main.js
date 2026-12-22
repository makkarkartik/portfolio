const site='https://kartikmakkar.com/',git='https://github.com/makkarkartik/';
const projects={
 makbench:{
   title:'MAKBench',tag:'Agent evaluation',color:'indigo',
   question:'How much does it cost for an agent to finish a task correctly?',
   sections:[
    ['The benchmark','I built ten enterprise tasks to compare seven models across two agent frameworks. For example, an agent has to update a CRM pipeline using records in a prepared workspace.'],
    ['How I grade a run','Each attempt starts in a fresh Docker workspace. A separate container reads the finished state and runs checks the agent never sees. That lets two agents take different paths to the same correct result.'],
    ['How to read the scores','I track completion, repeatability and cost per successful run. A cheap model can get expensive if most of its runs fail. The leaderboard describes performance on these ten tasks under the tested budgets.']
   ],
   links:[['View leaderboard',site+'makbench.html#results'],['Task suite',site+'makbench.html#task'],['GitHub',git+'makbench']]
 },
 hcft:{
   title:'HCFT',tag:'Model fine-tuning',color:'teal',
   question:'Can a model tell when the documents in front of it support an answer?',
   sections:[
    ['Training with imperfect retrieval','I fine-tuned Gemma 12B with LoRA on healthcare facility documents. Each training example included five retrieved passages, keeping irrelevant passages and near misses in the mix. About 8,500 examples passed quality checks.'],
    ['What the model learned','Across 1,880 questions, the model reached 79.5% balanced accuracy on the decision to answer or decline. It declined 74% of questions that had no supporting evidence.'],
    ['What the score covers','Balanced accuracy gives equal weight to both kinds of questions. A separate evaluation used three model families to compare answer quality on 1,572 grounded examples, reversing answer order to check for position bias.']
   ],
   links:[['Read the study',site+'hcft.html'],['Calibration',site+'hcft.html#calibration'],['GitHub',git+'hcft-sft'],['Analyst agent',git+'hcft-analyst-agent']]
 },
 conclave:{
   title:'Conclave',tag:'Multi-agent systems',color:'violet',
   question:'How can several agents improve one document while keeping their disagreements visible?',
   sections:[
    ['Independent first drafts','I separated the first round of writing from the debate. Each expert starts with an independent proposal, so the first answer doesn’t set the direction for everyone else.'],
    ['Reviewing individual changes','Agents challenge specific edits. A reviewer assesses proposed changes before they enter the shared document. The group can trace how the draft evolved and revisit earlier decisions.'],
    ['Implementation','FastAPI and LangGraph coordinate the workflow. The React interface brings the proposals, feedback and shared draft together.']
   ],
   links:[['View on GitHub',git+'conclave']]
 },
 laika:{
   title:'Laika',tag:'Developer tools',color:'orange',
   question:'How much control should a developer hand to a coding agent?',
   sections:[
    ['A choice for each tool','I’m building a VS Code agent in TypeScript and React. Developers can choose their model provider and review the changes the agent proposes.'],
    ['Levels of autonomy','Manual, guarded and autonomous modes let developers decide which actions require approval. Individual tools can have their own rules and runtime overrides.'],
    ['In development','Orbit is an interface prototype within Laika. It connects the current task to the files the agent touches so developers can follow changes as they happen.']
   ],
   links:[['View on GitHub',git+'laika']]
 }
};
const $=q=>document.querySelector(q);
const menu=$('#menu'),nav=$('nav'),theme=$('#theme'),root=document.documentElement;
function showMenu(open){
 menu.setAttribute('aria-expanded',open);
 nav.classList.toggle('open',open);
 menu.querySelector('use').setAttribute('href',open?'#close':'#list');
}
menu.onclick=()=>showMenu(!nav.classList.contains('open'));
document.addEventListener('click',e=>{if(!menu.contains(e.target))showMenu(false)});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&nav.classList.contains('open')){showMenu(false);menu.focus()}});
function syncTheme(){
 const dark=root.dataset.theme==='dark';
 theme.querySelector('use').setAttribute('href',dark?'#sun':'#moon');
 theme.title='Use '+(dark?'light':'dark')+' theme';
 theme.setAttribute('aria-label',theme.title);
}
theme.onclick=()=>{root.dataset.theme=root.dataset.theme==='dark'?'light':'dark';syncTheme();try{localStorage.skyTheme=root.dataset.theme}catch{}};
syncTheme();
const notes=[
 'Comparing cost per successful task across 7 models and 2 agent frameworks.',
 'When should a model decline to answer? 79.5% balanced accuracy on 1,880 questions.',
 'A shared editor where AI agents challenge each other’s drafts.',
 'A VS Code agent with approval rules for each tool.'
];
const keys=Object.keys(projects);
const list=$('.projects');
list.innerHTML=keys.map((key,i)=>{
 const project=projects[key];
 return '<article class="project" id="'+key+'"><h3><button class="toggle" aria-expanded="false" aria-controls="info-'+key+'"><span class="lens" aria-hidden="true"></span><span class="description"><span class="tag">'+project.tag+'</span><span class="title">'+project.title+'</span><span class="brief">'+notes[i]+'</span></span><svg aria-hidden="true"><use href="#plus"/></svg></button></h3>'+
 '<div class="study" id="info-'+key+'" hidden><p class="lead">'+project.question+'</p>'+
 project.sections.map(([title,copy])=>'<h4>'+title+'</h4><p>'+copy+'</p>').join('')+
 '<div class="links">'+project.links.map(([label,href],j)=>'<a rel="noopener" target="_blank" class="'+(j?'':'pill')+'" href="'+href+'">'+label+'</a>').join('')+'</div></div></article>'
}).join('');
const controls=document.querySelectorAll('.layout button');
const articles=[...list.children];
controls.forEach((el,i)=>el.onclick=()=>{
 controls.forEach(b=>b.setAttribute('aria-pressed',b===el));
 list.classList.toggle('rows',i===1);measure();
});
let reading=-1;
const screenSmall=matchMedia('(max-width:800px)');
function readProject(i,move=false){
 reading=i;
 articles.forEach((a,n)=>{
   a.querySelector('button').setAttribute('aria-expanded',n===i);
   a.querySelector('.study').hidden=n!==i;
   a.classList.toggle('open',n===i)
 });
 measure();
 if(move&&i!==-1)articles[i].scrollIntoView({block:'start'});
}
articles.forEach((a,i)=>{
 a.querySelector('button').onclick=()=>{
   const select=reading!==i;

   readProject(select?i:-1);
   if(select){
    history.pushState(null,'','#'+a.id);
    a.scrollIntoView({block:'start'});
   }else{
    history.replaceState(null,'','#work');
    if(a.getBoundingClientRect().top<70)a.scrollIntoView({block:'start'})
   }
   locate();
 }
});
function route(){
 const i=keys.indexOf(location.hash.slice(1));
 readProject(i,i>=0);
 if(i<0&&(location.hash==='#top'||!location.hash))choose(0);
}
window.addEventListener('hashchange',route);
