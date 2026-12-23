(async()=>{const checks=[],ok=(name,value)=>{if(!value)throw Error(name);checks.push(name)},wait=ms=>new Promise(r=>setTimeout(r,ms));try{
 await window.initialAssetLoad;await JagoRepeatStudies.open(0);await wait(400);
 ok('Studio fills the window without scrolling',document.documentElement.scrollWidth<=innerWidth&&$('stage').clientHeight>400);
 for(const task of ['arrange','colour','motion','explore','check','export']){JagoRepeatShell.openTask(task);await wait(200);ok(task+' panel opens',!document.querySelector(`#panel>section[data-panel=${task}]`).hidden)}
 JagoRepeatShell.openTask('colour');flushHistory();const before=assets.map(a=>a.src).join(),ground=$('bg').value;document.querySelectorAll('#ways .way')[2].click();await wait(900);
 ok('Colourway recolours the artwork',assets.map(a=>a.src).join()!==before&&$('bg').value!==ground);undoAction();ok('Undo restores the artwork',assets.map(a=>a.src).join()===before&&$('bg').value===ground);
 ok('Send sits in the bar',$('sendToStudio').closest('#bar'));ok('Selected text sizes stay readable',parseFloat(getComputedStyle(document.body).fontSize)>=14);
 const doc=await JagoSuite.adapter.captureDocument();await JagoSuite.adapter.restoreDocument(doc);ok('Project round trip',assets.length===doc.assets.length);
 window.suiteTestResult={ok:true,checks};
}catch(e){window.suiteTestResult={ok:false,error:e.stack,checks}}})();
