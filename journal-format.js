/* Journal formatting: plain source is retained; only the display is transformed. */
(function(root){
 "use strict";
 const envNames=["align","align*","alignat","alignat*","gather","gather*","equation","equation*","multline","multline*","CD"];
 const delimiters=[
  {left:"$$",right:"$$",display:true},
  {left:"\\[",right:"\\]",display:true},
  {left:"\\(",right:"\\)",display:false},
  ...envNames.map(name=>({left:"\\begin{"+name+"}",right:"\\end{"+name+"}",display:true,environment:true})),
  {left:"$",right:"$",display:false}
 ];
 function escaped(text,i){let n=0;while(i>0&&text[--i]==="\\")n++;return n%2===1}
 function closingIndex(text,start,delimiter){
  let braces=0;
  for(let i=start;i<text.length;i++){
   if(delimiter.left==="$"&&text[i]==="\n")return -1;
   if(braces<=0&&text.startsWith(delimiter.right,i)&&!escaped(text,i)){
    if(delimiter.right==="$"&&(text[i+1]==="$"||text[i-1]==="$"))continue;
    return i;
   }
   if(text[i]==="\\"){i++;continue}
   if(text[i]==="{")braces++;
   else if(text[i]==="}")braces=Math.max(0,braces-1);
  }
  return -1;
 }
 function tokenize(text){
  const tokens=[];let cursor=0,plain=0;
  const pushText=end=>{if(end>plain)tokens.push({type:"text",value:text.slice(plain,end)})};
  while(cursor<text.length){
   if(escaped(text,cursor)){cursor++;continue}
   const delimiter=delimiters.find(d=>text.startsWith(d.left,cursor));
   if(!delimiter){cursor++;continue}
   const start=cursor+delimiter.left.length;
   const end=closingIndex(text,start,delimiter);
   if(end<0){
    // Keep an unfinished display formula intact, including its line breaks.
    if(delimiter.display){pushText(cursor);tokens.push({type:"unfinished",value:text.slice(cursor),display:true});return tokens}
    cursor=start;continue;
   }
   pushText(cursor);
   const stop=end+delimiter.right.length;
   tokens.push({type:"math",value:delimiter.environment?text.slice(cursor,stop):text.slice(start,end),raw:text.slice(cursor,stop),display:delimiter.display});
   cursor=plain=stop;
  }
  pushText(text.length);return tokens;
 }
 function linesFromTokens(tokens){
  const lines=[[]];
  for(const token of tokens){
   if(token.type!=="text"){lines.at(-1).push(token);continue}
   token.value.split("\n").forEach((line,i)=>{
    if(i)lines.push([]);
    if(line)lines.at(-1).push({type:"text",value:line});
   });
  }
  return lines;
 }
 function listItem(line){
  const first=line[0];
  if(!first||first.type!=="text")return null;
  const match=first.value.match(/^[ \t]*[-•][ \t]+/);
  if(!match)return null;
  const rest=first.value.slice(match[0].length);
  return [...(rest?[{type:"text",value:rest}]:[]),...line.slice(1)];
 }
 function render(target,text){
  const doc=target.ownerDocument;target.replaceChildren();
  let list=null;
  function renderTokens(container,tokens){
   for(const token of tokens){
    if(token.type!=="math"){container.append(doc.createTextNode(token.value));continue}
    const span=doc.createElement("span");
    span.className=token.display?"journal-math-display":"journal-math-inline";
    try{
     if(!root.katex)throw Error("KaTeX unavailable");
     root.katex.render(token.value,span,{displayMode:token.display,output:"htmlAndMathml",throwOnError:true,trust:false,strict:"ignore",maxSize:20,maxExpand:500});
    }catch{
     span.textContent=token.raw;span.classList.add("journal-math-unfinished");
    }
    container.append(span);
   }
  }
  for(const line of linesFromTokens(tokenize(text))){
   const item=listItem(line);
   if(item){
    if(!list){list=doc.createElement("ul");target.append(list)}
    const li=doc.createElement("li");
    if(item.length)renderTokens(li,item);else li.append(doc.createElement("br"));
    list.append(li);continue;
   }
   list=null;
   if(!line.length){const gap=doc.createElement("div");gap.className="journal-line-gap";target.append(gap);continue}
   const p=doc.createElement("p");renderTokens(p,line);target.append(p);
  }
 }
 function currentLine(text,pos){
  const start=pos===0?0:text.lastIndexOf("\n",pos-1)+1;const n=text.indexOf("\n",pos);
  return {start,end:n<0?text.length:n,before:text.slice(start,pos),after:text.slice(pos,n<0?text.length:n)};
 }
 function inDisplay(text,pos){const tokens=tokenize(text.slice(0,pos));return tokens.at(-1)?.type==="unfinished"&&tokens.at(-1).display}
 function dashShortcut(text,start,end){
  if(start!==end)return null;
  const line=currentLine(text,start);
  if(!/^[ \t]*- $/.test(line.before)||inDisplay(text,line.start))return null;
  return {start:start-2,end:start,replacement:"• "};
 }
 function enterShortcut(text,start,end){
  const line=currentLine(text,start);
  const m=line.before.match(/^([ \t]*)[-•][ \t]/);
  if(!m||inDisplay(text,line.start))return null;
  if(start===end&&!line.before.slice(m[0].length).trim()&&!line.after.trim()){
   return {start:line.start,end:line.end,replacement:""};
  }
  if(!line.before.slice(m[0].length).trim())return null;
  return {start,end,replacement:"\n"+m[1]+"• "};
 }
 function applyEdit(input,edit){
  if(!edit)return false;
  const length=input.value.length-edit.end+edit.start+edit.replacement.length;
  if(input.maxLength>=0&&length>input.maxLength)return false;
  input.setRangeText(edit.replacement,edit.start,edit.end,"end");
  return true;
 }
 function attach(input,onChange){
  input.addEventListener("input",e=>{
   if(!e.isComposing&&(e.inputType==="insertText"||e.inputType==="insertCompositionText"||e.inputType===""))applyEdit(input,dashShortcut(input.value,input.selectionStart,input.selectionEnd));
   onChange();
  });
  input.addEventListener("beforeinput",e=>{
   if(e.isComposing||e.inputType!=="insertLineBreak"||!e.cancelable)return;
   const edit=enterShortcut(input.value,input.selectionStart,input.selectionEnd);
   if(edit&&applyEdit(input,edit)){e.preventDefault();onChange()}
  });
 }
 const api={tokenize,linesFromTokens,listItem,dashShortcut,enterShortcut,render,attach};
 if(typeof module==="object"&&module.exports)module.exports=api;
 else root.JournalFormat=api;
})(typeof window==="object"?window:globalThis);
