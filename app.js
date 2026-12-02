applyStaticTranslations();

const APP_VERSION='1.60';document.title=t('app_title',{version:APP_VERSION});const versionLabel=document.getElementById('appVersion');if(versionLabel)versionLabel.textContent=t('app_version',{version:APP_VERSION});const $=id=>document.getElementById(id);let lastResults=null;let formBodyResults=null;let kbjuUnlocked=false;
function updateHipsField(){$('hips').disabled=false;}
const fields=['age','sex','height','weight','activity','goal','training','waist','neck','hips','chest','abdomen','wrist','bodyfat','muscular'];
const defaultValues={age:'44',sex:'male',height:'185',weight:'112',waist:'102',chest:'116',hips:'112',abdomen:'106',neck:'42',wrist:'20',bodyfat:'',activity:'1.375',goal:'lose',training:'no',muscular:'unknown'};
function getFakeValues(){return {age:t("e_g_39"),height:t("e_g_170"),weight:t("e_g_75"),chest:t("e_g_94"),hips:t("e_g_98"),abdomen:t("e_g_86"),waist:t("e_g_82"),neck:t("e_g_35"),wrist:t("e_g_16"),bodyfat:t("hint_bodyfat"),sex:'female',activity:'1.2',goal:'lose',training:'no',muscular:'unknown'}}
let cheatsEnabled=false;
function applyInputValues(values){
 fields.forEach(id=>{const el=$(id);const hidden=el.type==='hidden';el.value=hidden?defaultValues[id]:(cheatsEnabled?(values[id]||''):'');if(el.tagName!=='SELECT'&&!hidden)el.placeholder=getFakeValues()[id]||'';el.classList.remove('fake-value')});
 updateHipsField();setCalculatedState(false);formBodyResults=null;lastResults=null;kbjuUnlocked=false;
 ['formBodyContent','resultsContent','goalContent','nutritionContent'].forEach(id=>$(id).classList.remove('show'));
 ['emptyFormBody','emptyResults','emptyGoal','emptyNutrition'].forEach(id=>$(id).classList.remove('hidden'));
 $('formMessage').classList.add('hidden');
}
function applyCheatValues(){cheatsEnabled=!cheatsEnabled;applyInputValues(cheatsEnabled?defaultValues:getFakeValues());$('logoPreset').classList.toggle('is-active',cheatsEnabled);$('logoPreset').setAttribute('aria-pressed',String(cheatsEnabled));if($('saveToggle').checked)saveData()}
let tabBeforeSettings='calc';function setTab(tab){if(tab==='settings'&& !document.getElementById('tab-settings').classList.contains('active')){const active=document.querySelector('.tab-panel.active');if(active&&active.id!=='tab-settings')tabBeforeSettings=active.id.replace('tab-','')}document.querySelectorAll('.nav button').forEach(b=>b.classList.toggle('active',b.dataset.tab===tab));document.querySelectorAll('.tab-panel').forEach(p=>p.classList.toggle('active',p.id==='tab-'+tab));const sb=$('settingsTop');if(sb){sb.classList.toggle('is-open',tab==='settings');sb.setAttribute('aria-pressed',String(tab==='settings'));}if(tab==='formBody'&&formBodyResults)renderFormBody(formBodyResults);if(tab==='results'&&lastResults)renderResults(lastResults);if(tab==='nutrition'&&lastResults&&kbjuUnlocked)renderNutrition(lastResults)}
document.querySelectorAll('.nav button').forEach(b=>b.addEventListener('click',()=>setTab(b.dataset.tab)));
function fitNavTabs(){const nav=document.querySelector('.nav');if(!nav)return;const buttons=[...nav.querySelectorAll('button')];buttons.forEach(b=>{b.style.fontSize='16px';b.style.height='auto';b.style.whiteSpace='normal'});const maxHeight=Math.max(...buttons.map(b=>b.getBoundingClientRect().height));buttons.forEach(b=>b.style.height=maxHeight+'px');}
window.addEventListener('resize',fitNavTabs);fitNavTabs();$('sex').addEventListener('change',updateHipsField);updateHipsField();const editButton=$('editBtn');if(editButton)editButton.addEventListener('click',()=>setTab('calc'));
function val(id){const x=$(id).value;return x===''?null:Number(x)}
function fmt(n,d=0){return Number.isFinite(n)?n.toLocaleString(currentLanguage==='en'?'en-US':'ru-RU',{maximumFractionDigits:d,minimumFractionDigits:d}):'—'}
function round(n){return Math.round(n)}
function validate(){const age=val('age'),h=val('height'),w=val('weight'),sex=$('sex').value;let errors=[];if(!$('activity').value)errors.push(t("select_an_activity_level"));if(!$('goal').value)errors.push(t("select_a_goal"));if(age===null||age<13||age>100)errors.push(t("enter_an_age_from_13_to_100_years"));if(!sex)errors.push(t("select_a_sex_for_the_calculation_formulas"));if(h===null||h<100||h>250)errors.push(t("enter_a_height_from_100_to_250_cm"));if(w===null||w<25||w>350)errors.push(t("enter_a_weight_from_25_to_350_kg"));const limits={waist:[35,220],chest:[45,250],abdomen:[35,250],neck:[20,80],hips:[45,250],wrist:[10,35],bodyfat:[2,70]};for(const [id,[min,max]] of Object.entries(limits)){const x=val(id);const label=$(''+id).labels?.[0]?.textContent||id;if(id!=='bodyfat'&&x===null)errors.push(t("complete_value",{p0:label.replace(' *','')}));else if(x!==null&&(x<min||x>max))errors.push(t("check_value_the_allowed_range_is_value_value",{p0:label,p1:min,p2:max}))}return errors}
function mifflin(age,sex,h,w){return 10*w+6.25*h-5*age+(sex==='male'?5:-161)}
function navyBF(sex,h,neck,hips,abdomen,waist){
  // US Navy circumference formula; convert all measurements from cm to inches.
  const inch=x=>x/2.54, log10=Math.log10;
  const height=inch(h), abdomenIn=inch(abdomen), hipsIn=inch(hips), n=inch(neck);
  if(sex==='male'){
    if(!abdomen||!neck||abdomen<=neck)return null;
    return 86.010*log10(abdomenIn-n)-70.041*log10(height)+36.76;
  }
  if(!waist||!neck||!hips||waist+hips<=neck)return null;
  return 163.205*log10(inch(waist)+hipsIn-n)-97.684*log10(height)-78.387;
}
function estimate(includeComposition=true){const age=val('age'),sex=$('sex').value,h=val('height'),w=val('weight'),goal=$('goal')?.value||'maintain',activity=Number($('activity').value),training=$('training').value,waist=val('waist'),chest=val('chest'),abdomen=val('abdomen'),neck=val('neck'),hips=val('hips'),inputBF=val('bodyfat'),muscular=$('muscular').value;const bmi=w/((h/100)**2);const factor=activity;let bmr=null,tdee=null;let bfCirc=null,bf=null,bfSource='',fat=null,lean=null;if(includeComposition){
  bfCirc=age>=20?navyBF(sex,h,neck,hips,abdomen,waist):null;
  if(bfCirc!==null&&(!Number.isFinite(bfCirc)||bfCirc<2||bfCirc>70))bfCirc=null;
  // A body-fat percentage supplied by the user is the primary composition source.
  // US Navy remains available as a fallback and as a comparison estimate.
  if(inputBF!==null){
    bf=inputBF;
    bfSource=t("body_fat_percentage_entered_by_the_user");
    fat=w*bf/100;
    lean=w-fat;
  }else if(bfCirc!==null){
    bf=bfCirc;
    bfSource=t("us_navy_circumference_estimate");
    fat=w*bf/100;
    lean=w-fat;
  }else{
    bf=null;fat=null;lean=null;
    bfSource=t("insufficient_suitable_data_for_us_navy_estimation");
  }
}
// Katch–McArdle: basal metabolism is based on lean body mass derived from the
// user-supplied body-fat percentage when present, otherwise from US Navy.
// No Mifflin fallback: avoid silently switching the requested calculation method.
if(age>=18&&lean!==null&&Number.isFinite(lean)&&lean>0){
  bmr=370+21.6*lean;
  tdee=bmr*factor;
}
// До 18 лет не назначаем автоматическую взрослую калорийность или нормы БЖУ.
let calories=null,calorieNote='';if(age<18){calorieNote=t("adult_calorie_and_macro_calculations_do_not_apply_to_ages_13_17_a")}else if(tdee===null){calorieNote=t("katch_mcardle_requires_calculated_fat_free_mass_check_your_circum")}else{let target=tdee;if(goal==='lose')target=tdee*.85;else if(goal==='gain')target=tdee*1.08;calories=Math.round(target/10)*10;calorieNote=t("a_calculated_number_is_a_guide_not_an_exact_measurement_of_your_n")}
// v1.51: protein and fat use the same prioritized lean-body-mass source.
// Katch–McArdle determines energy expenditure only, not macronutrient gram targets.
// These are adjustable application heuristics, not coefficients from Katch–McArdle.
let protein=null,fatG=null,carbG=null,proteinKcal=null,fatKcal=null,carbKcal=null,fiber=null,proteinPerLean=null,fatPerLean=null,fatAdjusted=false;
if(calories!==null&&lean!==null&&lean>0){
  proteinPerLean=training==='yes'?2.0:(goal==='maintain'?1.6:1.8);
  fatPerLean=goal==='lose'?0.8:goal==='gain'?1.0:0.9;
  protein=Math.round(lean*proteinPerLean);
  const leanFat=Math.round(lean*fatPerLean);
  // Protect against unusually low or high fat shares when activity/energy changes.
  const fatMin=Math.ceil(calories*0.20/9);
  const fatMax=Math.floor(calories*0.35/9);
  fatG=Math.min(fatMax,Math.max(fatMin,leanFat));
  fatAdjusted=fatG!==leanFat;
  proteinKcal=protein*4;
  fatKcal=fatG*9;
  carbG=Math.max(0,Math.round((calories-proteinKcal-fatKcal)/4));
  carbKcal=carbG*4;
  fiber=age>=18?Math.max(25,Math.round(calories/1000*14)):null;
}
let bmiClass='';if(age>=18){bmiClass=bmi<18.5?t("underweight"):bmi<25?t("normal_range"):bmi<30?t("excess_weight"):bmi<35?t("class_i_obesity"):bmi<40?t("class_ii_obesity"):t("class_iii_obesity")}else bmiClass=t("assessment_by_age_and_sex");
let waistRatio=waist!==null?waist/h:null;let notes=[];if(inputBF!==null&&bfCirc!==null&&Math.abs(inputBF-bfCirc)>=5)notes.push(t("your_entered_body_fat_percentage_differs_noticeably_from_the_circ"));if(bf===null)notes.push(t("body_fat_could_not_be_estimated_insufficient_suitable_data_fat_ma"));if(age<18)notes.push(t("calories_macros_and_fibre_are_not_automatically_assigned_for_adol"));if(age>=18&&tdee===null)notes.push(t("calories_were_not_calculated_katch_mcardle_requires_fat_free_mass"));if(age>=18&&goal==='lose'&&calories<1200)notes.push(t("calculated_calories_are_very_low_do_not_treat_this_as_a_prescript"));return{age,sex,h,w,goal,bmi,bmiClass,bmr,tdee,calories,calorieNote,protein,fatG,carbG,proteinKcal,fatKcal,carbKcal,fiber,proteinPerLean,fatPerLean,fatAdjusted,bf,bfCirc,inputBF,bfSource,fat,lean,waistRatio,waist,chest,abdomen,hips,notes,training,muscular};}
function metric(name,value,unit,desc,feature=false,tag=''){return `<div class="metric ${feature?'feature':''}"><div class="name">${name}</div><div class="value">${value} <span class="unit">${unit}</span></div><div class="desc">${desc||''}</div>${tag?`<span class="tag ${tag===t("approximate")?'warn':''}">${tag}</span>`:''}</div>`}
function renderNutrition(r){
 $('emptyNutrition').classList.add('hidden');$('nutritionContent').classList.add('show');
 let n='',extras='';const chart=$('macroChart');chart.hidden=true;chart.innerHTML='';
 if(r.calories!==null){
  n+=metric(t("daily_calories"),fmt(r.calories),t("kcal_day"),'',true,t("estimate"));
  n+=metric(t("protein"),fmt(r.protein),t("g_day"),fmt(r.proteinKcal)+t("kcal"));
  n+=metric(t("fat_2"),fmt(r.fatG),t("g_day"),fmt(r.fatKcal)+t("kcal"));
  n+=metric(t("carbohydrates"),fmt(r.carbG),t("g_day"),fmt(r.carbKcal)+t("kcal"));
  const kcal=[r.proteinKcal,r.fatKcal,r.carbKcal].map(v=>Math.max(0,Number(v)||0));
  const total=kcal.reduce((sum,v)=>sum+v,0);
  if(total>0){
   const pct=kcal.map(v=>v/total*100);
   const colors=['#3b82f6','#f59e0b','#16a085'];
   const labels=[t("protein"),t("fat_2"),t("carbohydrates")];
   const first=pct[0],second=first+pct[1];
   chart.innerHTML=`<h3>${t("macronutrient_calorie_distribution")}</h3><div class="macro-chart-layout"><div class="macro-donut" role="img" aria-label="${t("protein_value_fat_value_carbohydrates_value",{p0:fmt(pct[0],1),p1:fmt(pct[1],1),p2:fmt(pct[2],1)})}" style="background:conic-gradient(${colors[0]} 0% ${first}%,${colors[1]} ${first}% ${second}%,${colors[2]} ${second}% 100%)"><div class="macro-donut-center">${t("macros")}<small>${t("100_of_macro_energy")}</small></div></div><div class="macro-legend">${labels.map((label,i)=>`<div class="macro-legend-item"><span class="macro-swatch" style="background:${colors[i]}"></span><span>${label}</span><strong>${fmt(pct[i],1)}%</strong></div>`).join('')}</div></div><p class="small" style="margin-top:14px">${t("shares_are_based_on_energy_protein_and_carbohydrates_provide_4_kc")}</p>`;
   chart.hidden=false;
  }
  if(r.fiber!==null)extras+=metric(t("fibre"),fmt(r.fiber),t("g_day"),t("separate_daily_target"));
  extras+=metric(t("water"),fmt(Math.round(r.w*30/100)/10,1),t("l_day"),t("about_30_ml_kg_depends_on_activity_climate_and_health"));
 }else{
  n+=metric(t("daily_calories"),t("not_assigned_2"),'—','',true,t("cautious_mode"));
  n+=metric(t("macros"),t("not_assigned"),'—',t("adult_targets_are_not_applied_automatically"),true);
 }
 $('nutritionCards').innerHTML=n;
 $('hydrationCards').innerHTML=extras;
 $('nutritionNotes').innerHTML='';
}
function bodySticker(sex,index,teen=false){
  // Hand-drawn, schematic body stickers. The silhouettes illustrate body shape only, not a diagnosis.
  const widths=teen?[12,17,23]:[10,14,18,23,27,31];
  const w=widths[Math.min(index,widths.length-1)];
  const female=sex==='female';
  const head=teen?10:11;
  const shoulder=female?w*.72:w*.9;
  const hip=female?w*1.02:w*.78;
  const waist=female?w*.58:w*.72;
  const arm= Math.max(4,w*.18);
  const left=32;
  const bodyTop=27;
  const bodyBottom=teen?57:61;
  const hipY=female?bodyTop+20:bodyTop+21;
  const legSpread=Math.min(10,5+index*0.6);
  const hair=female?'<path class="hair" d="M23 15 Q20 2 32 3 Q44 3 41 17 L40 27 Q36 22 35 17 Q29 22 24 22 Z"/>':'<path class="hair" d="M22 12 Q24 2 32 3 Q41 3 42 12 L40 16 Q32 12 24 16 Z"/>';
  let torso;
  if(female){torso=`<path class="clothes" d="M${left-shoulder} ${bodyTop+2} Q${left-shoulder*.6} ${bodyTop-3} ${left-5} ${bodyTop} L${left- waist/2} ${bodyTop+13} Q${left} ${bodyTop+17} ${left+waist/2} ${bodyTop+13} L${left+5} ${bodyTop} Q${left+shoulder*.6} ${bodyTop-3} ${left+shoulder} ${bodyTop+2} L${left+hip} ${hipY+5} Q${left+hip} ${hipY+10} ${left+hip*.7} ${hipY+10} L${left+waist*.5} ${bodyBottom-2} L${left-waist*.5} ${bodyBottom-2} L${left-hip*.7} ${hipY+10} Q${left-hip} ${hipY+10} ${left-hip} ${hipY+5} Z"/>`;
  }else{torso=`<path class="clothes" d="M${left-shoulder} ${bodyTop+2} Q${left-shoulder*.6} ${bodyTop-4} ${left-5} ${bodyTop} L${left-waist/2} ${bodyTop+17} L${left-hip*.75} ${bodyBottom-2} L${left+hip*.75} ${bodyBottom-2} L${left+waist/2} ${bodyTop+17} L${left+5} ${bodyTop} Q${left+shoulder*.6} ${bodyTop-4} ${left+shoulder} ${bodyTop+2} L${left+shoulder*.9} ${bodyTop+20} L${left+hip*.75} ${bodyBottom-2} L${left-hip*.75} ${bodyBottom-2} L${left-shoulder*.9} ${bodyTop+20} Z"/>`}
  return `<svg class="body-sticker" viewBox="0 0 64 82" role="img" aria-label="${t("schematic_value_figure_for_the_bmi_category",{p0:female?t("female"):t("male")})}"><path d="M20 31 Q14 42 19 53 M44 31 Q50 42 45 53" fill="none" stroke="#35464b" stroke-width="${arm}" stroke-linecap="round"/><path d="M${left-hip*.48} ${bodyBottom-2} Q${left-hip*.5} 67 ${left-legSpread*-1+left-5} 77 M${left+hip*.48} ${bodyBottom-2} Q${left+hip*.5} 67 ${left+legSpread+5} 77" fill="none" stroke="#35464b" stroke-width="${Math.max(5,Math.min(9,w*.23))}" stroke-linecap="round"/><circle cx="32" cy="14" r="${head}"/>${hair}${torso}<path d="M24 22 Q32 25 40 22" fill="none" stroke="#35464b" stroke-width="1.4" stroke-linecap="round"/></svg>`;
}
function renderFormBody(r){
 $('emptyFormBody').classList.add('hidden');$('formBodyContent').classList.add('show');
 const index=(Number(r.wrist)*100)/Number(r.h);const male=r.sex==='male';const cut1=male?9.2:8.8;const cut2=male?10.2:9.8;const ix=index<cut1?0:index<=cut2?1:2;
 $('cassValue').innerHTML=metric(t("your_frame_index"),fmt(index,2),'','',true).replace('class="metric feature"','class="metric feature fullcard"');
 const rows=[[t("asthenic_small_frame"),male?t("below_9_2"):t("below_8_8"),t("slender_bones_narrow_shoulders_and_long_limbs_minimal_natural_ske")],[t("normosthenic_medium_frame"),male?t("range_9_2_10_2"):t("range_8_8_9_8"),t("classic_proportions_an_ideal_balance_between_skeletal_frame_densi")],[t("hypersthenic_large_frame"),male?t("above_10_2"):t("above_9_8"),t("heavy_broad_bones_and_a_large_rib_cage_a_powerful_structural_foun")]];
 $('cassCategories').innerHTML=rows.map((row,i)=>`<div class="bmi-row ${i===ix?'selected':''}"><div class="bmi-range"><strong>${row[0]}</strong>${i===ix?`<span class="tag">${t("your_type")}</span>`:''}</div><div class="bmi-description"><strong>${row[1]}</strong><div class="small">${row[2]}</div></div></div>`).join('');
 const whr=Number(r.waist)/Number(r.hips);$('whrValue').innerHTML=metric(t("your_whr"),fmt(whr,2),'','',true).replace('class="metric feature"','class="metric feature fullcard"');
 const bands=[[t("hourglass"),t("chest_hips_well_defined_waist"),male?t("range_up_to_0_85_0_90"):t("range_up_to_0_75_0_80")],[t("pear_triangle"),t("hips_noticeably_wider_than_chest_and_shoulders"),male?t("range_up_to_0_90"):t("range_up_to_0_80")],[t("inverted_triangle"),t("chest_and_shoulders_wider_than_hips_waist_narrower_than_hips"),male?t("0_90_up_to_0_95"):t("0_80_up_to_0_85")],[t("rectangle_banana"),t("chest_waist_hips_little_waist_definition"),male?t("range_0_90_0_95"):t("range_0_80_0_85")],[t("apple_round_oval"),t("waist_is_as_wide_as_or_wider_than_the_chest_and_hips"),male?t("0_90_1_0_critical_on_this_chart"):t("range_above_0_85")],[t("diamond_rhombus"),t("narrow_shoulders_chest_wider_abdomen_and_hips"),male?t("range_0_91_0_95_"):t("range_0_81_0_85_")]];
 const matches=male?[whr<=.90,whr<=.90,whr<=.95,whr>=.90&&whr<=.95,whr>.90,whr>=.91]:[whr<=.80,whr<=.80,whr<=.85,whr>=.80&&whr<=.85,whr>.85,whr>=.81];
 $('whrCategories').innerHTML=bands.map((row,i)=>`<div class="bmi-row ${matches[i]?'selected':''}"><div class="bmi-range"><strong>${row[0]}</strong>${matches[i]?`<span class="tag">${t("whr_match")}</span>`:''}</div><div class="bmi-description"><strong>${row[2]}</strong><div class="small">${row[1]}</div></div></div>`).join('')+`<p class="small">${t("the_ranges_overlap_all_matching_whr_ranges_are_highlighted_to_ass")}</p>`;
}

function renderResults(r){
  $('emptyResults').classList.add('hidden');
  $('resultsContent').classList.add('show');
  const whtr=Number(r.waist)/Number(r.h);
  $('bmiValue').innerHTML=metric(t("your_whtr"),fmt(whtr,2),'','',true).replace('class="metric feature"','class="metric feature fullcard"');
  const ranges=[t("below_0_35"),t("range_0_35_0_41"),t("range_0_42_0_46"),t("range_0_47_0_49"),t("range_0_50_0_53"),t("range_0_54_0_57"),t("range_0_58_0_62"),t("0_63_and_above")];
  const female=[t("marked_thinness"),t("slim_figure"),t("healthy_range"),t("healthy_range"),t("overweight"),t("significant_excess_weight"),t("abdominal_obesity"),t("critical_obesity")];
  const male=[t("marked_thinness"),t("slim_figure"),t("healthy_range"),t("healthy_range"),t("healthy_range_boundary"),t("overweight"),t("significant_excess_weight"),t("abdominal_obesity")];
  const teen=[t("marked_thinness"),t("possible_underweight"),t("healthy_range_ideal"),t("overweight_caution"),t("childhood_obesity"),t("severe_obesity"),t("critical_obesity"),t("critical_obesity")];
  const isTeen=Number(r.age)<18;
  const labels=isTeen?teen:r.sex==='female'?female:male;
  $('whtrTableTitle').textContent=t("whtr_reference_chart")+(isTeen?t("children_and_adolescents_ages_5_17"):r.sex==='female'?t("women_2"):t("men_2"));
  const ix=whtr<.35?0:whtr<.42?1:whtr<.47?2:whtr<.50?3:whtr<.54?4:whtr<.58?5:whtr<.63?6:7;
  const rows=[];
  if(!isTeen){
    const adultRows=[
      {range:t("below_0_35"),label:labels[0],min:-Infinity,max:.35},
      {range:t("range_0_35_0_41"),label:labels[1],min:.35,max:.42},
      ...(r.sex==='female' ? [
        {range:t("range_0_42_0_49"),label:t("healthy_range"),min:.42,max:.50},
        {range:t("range_0_50_0_53"),label:t("overweight"),min:.50,max:.54}
      ] : [
        {range:t("range_0_42_0_53"),label:t("healthy_range"),min:.42,max:.54}
      ]),
      {range:t("range_0_54_0_57"),label:labels[5],min:.54,max:.58},
      {range:t("range_0_58_0_62"),label:labels[6],min:.58,max:.63},
      {range:t("0_63_and_above"),label:labels[7],min:.63,max:Infinity}
    ];
    for(const row of adultRows) rows.push({range:row.range,label:row.label,selected:whtr>=row.min&&whtr<row.max});
  }else{
    for(let i=0;i<ranges.length;i++)rows.push({range:ranges[i],label:labels[i],selected:i===ix});
  }
  $('bmiCategories').innerHTML=rows.map(row=>`<div class="bmi-row ${row.selected?'selected':''}"><div class="bmi-range"><strong>${row.range}</strong>${row.selected?`<span class="tag">${t("your_result")}</span>`:''}</div><div class="bmi-description"><strong>${row.label}</strong></div></div>`).join('');
}
function renderGoal(r){$('emptyGoal').classList.add('hidden');$('goalContent').classList.add('show');const fatMass=r.fat===null?'—':fmt(r.fat,1);$('bodyCards').className='cards goal-metrics body-equation';$('bodyCards').innerHTML='<div class="equation-group">'+
'<div class="metric body-number"><div class="value">'+(r.lean===null?'—':fmt(r.lean,1))+` <span class="unit"><strong>${t("kg")}</strong></span></div><div class="desc body-description">${t("ffm")}</div></div>`+
'<div class="metric-operator">+</div>'+
'<div class="metric body-number"><div class="value">'+fatMass+` <span class="unit"><strong>${t("kg")}</strong></span></div><div class="desc body-description">${t("fat")}</div></div>`+
'<div class="metric-operator">=</div>'+
'<div class="metric body-number"><div class="value">'+fmt(r.w,1)+` <span class="unit"><strong>${t("kg")}</strong></span></div><div class="desc body-description">${t("current_weight")}</div></div></div>`+
`<div class="body-footnote">${t("ffm_fat_free_mass_includes_muscles_bones_skin_internal_organs_wat")}`+r.bfSource+'.</div>'+
'<div class="body-fat-summary"><strong>'+(r.bf===null?'—':fmt(r.bf,1)+'%')+`</strong><span>${t("body_fat")}</span></div>`;
const sexLabel=r.sex==='female'?t("women"):t("men");
const ageBand=r.age>=20&&r.age<=39?t("ages_20_39"):r.age>=40&&r.age<=59?t("ages_40_59"):r.age>=60&&r.age<=79?t("ages_60_79"):null;
$('fatTableTitle').textContent=t("body_fat_chart_value_value",{p0:sexLabel,p1:ageBand||t("age_outside_the_20_79_range")});
const ageIndex=r.age>=20&&r.age<=39?0:r.age>=40&&r.age<=59?1:r.age>=60&&r.age<=79?2:-1;
const female=r.sex==='female';
// Approved app-specific combined ACE/age-band scale, not an official WHO/ACE clinical classification.
// Each row is [label, lower inclusive bound, upper exclusive bound].
const categoryNames=[t("unsafely_low_body_fat"),t("minimum_body_fat"),t("athletic_build"),t("fitness"),t("healthy_range"),t("excess_body_fat"),t("obesity")];
const bounds=female?
  [[0,10,14,21,25,33,39,Infinity],[0,10,14,21,25,34,40,Infinity],[0,10,14,21,25,36,42,Infinity]]:
  [[0,2,6,14,18,20,25,Infinity],[0,2,6,14,18,22,28,Infinity],[0,2,6,14,18,25,30,Infinity]];
const descriptions=[
 t("below_the_minimum_range_health_risks_are_possible_seek_profession"),
 t("very_low_body_fat_close_to_the_physiological_minimum"),
 t("a_level_associated_with_an_athletic_physique"),
 t("a_level_associated_with_a_fitness_physique"),
 t("age_specific_healthy_reference_range_in_the_app_s_scale"),
 t("body_fat_above_the_reference_range_for_this_age"),
 t("high_body_fat_on_this_scale_this_is_not_a_diagnosis_on_its_own")
];
const rows=[];
if(ageIndex>=0){
 const edges=bounds[ageIndex];
 for(let i=0;i<categoryNames.length;i++){
   const low=edges[i],high=edges[i+1];
   const range=i===0?t("below_value",{p0:high}):i===categoryNames.length-1?t("value_and_above",{p0:low}):`${low}–${high-1}%`;
   rows.push({category:categoryNames[i],range,low,high,desc:descriptions[i]});
 }
}
// Preserve the goal selector's existing semantics; do not introduce a classification-based target picker.
const inRange=row=>r.bf!==null&&Number.isFinite(r.bf)&&r.bf>=row.low&&r.bf<row.high;
$('fatCategories').innerHTML=(ageIndex<0?`<div class="callout">${t("this_adult_scale_does_not_apply_to_this_age_adolescents_need_an_a")}</div>`:'')+
 rows.map(row=>`<div class="fat-row ${inRange(row)?'selected':''}"><div class="bmi-range"><strong>${t("value_body_fat",{p1:row.range})}</strong>${inRange(row)?`<span class="tag">${t("your_range")}</span>`:''}</div><div><strong>${row.category}</strong><div class="small">${row.desc}</div></div></div>`).join('')+
 ''
}
function setCalculatedState(isCalculated){['formBody','results','goalTab'].forEach(tab=>$('tab-'+tab).classList.toggle('calculated',isCalculated));}
function runCalculation(){
 const message=$('formMessage');message.classList.add('hidden');message.textContent='';
 try{
  const errors=validate();
  if(errors.length){message.textContent=t("check_your_data")+errors.join(' ');message.classList.remove('hidden');message.classList.add('warn');message.scrollIntoView({behavior:'smooth',block:'nearest'});return;}
  const newForm={wrist:val('wrist'),h:val('height'),waist:val('waist'),chest:val('chest'),abdomen:val('abdomen'),hips:val('hips'),sex:$('sex').value};
  const newResults=estimate(true);
  formBodyResults=newForm;lastResults=newResults;kbjuUnlocked=false;
  $('nutritionContent').classList.remove('show');$('emptyNutrition').classList.remove('hidden');
  renderFormBody(formBodyResults);renderResults(lastResults);renderGoal(lastResults);
  setCalculatedState(true);
  message.classList.add('hidden');message.classList.remove('warn');setTab('formBody');
  try{if($('saveToggle').checked)saveData()}catch(storageError){}
  window.scrollTo({top:0,behavior:'smooth'});
 }catch(err){message.textContent=t("the_calculation_failed_check_your_entries_and_try_again");message.classList.remove('hidden');message.classList.add('warn');console.error('FitFatTest calculation error:',err)}
}
setCalculatedState(false);$('calcForm').addEventListener('input',()=>{if(!cheatsEnabled)fields.forEach(id=>$(id).classList.remove('fake-value'));setCalculatedState(false);formBodyResults=null;lastResults=null;kbjuUnlocked=false;['formBodyContent','resultsContent','goalContent','nutritionContent'].forEach(id=>$(id).classList.remove('show'));['emptyFormBody','emptyResults','emptyGoal','emptyNutrition'].forEach(id=>$(id).classList.remove('hidden'));});$('calcForm').addEventListener('change',()=>{if(!cheatsEnabled)fields.forEach(id=>$(id).classList.remove('fake-value'));setCalculatedState(false);formBodyResults=null;lastResults=null;kbjuUnlocked=false;['formBodyContent','resultsContent','goalContent','nutritionContent'].forEach(id=>$(id).classList.remove('show'));['emptyFormBody','emptyResults','emptyGoal','emptyNutrition'].forEach(id=>$(id).classList.remove('hidden'));});$('calcForm').addEventListener('submit',e=>{e.preventDefault();runCalculation()});$('calculateBtn').addEventListener('click',e=>{e.preventDefault();runCalculation()});$('settingsTop').addEventListener('click',()=>setTab('settings'));$('logoPreset').addEventListener('click',applyCheatValues);$('settingsClose').addEventListener('click',()=>setTab(tabBeforeSettings||'calc'));$('editBtn').addEventListener('click',()=>setTab('calc'));$('editFormBodyBtn').addEventListener('click',()=>setTab('calc'));$('toBmiBtn').addEventListener('click',()=>{try{if(lastResults)renderResults(lastResults);setTab('results');window.scrollTo({top:0,behavior:'smooth'});}catch(err){console.error(t("whtr_calculation_error"),err);}});$('chooseGoalBtn').addEventListener('click',()=>{try{if(lastResults)renderGoal(lastResults);setTab('goalTab');requestAnimationFrame(()=>{$('bodyCards').scrollIntoView({behavior:'smooth',block:'center'});});}catch(err){console.error(t("body_composition_calculation_error"),err);}});$('editBodyBtn').addEventListener('click',()=>setTab('calc'));$('toNutrition').addEventListener('click',()=>{try{if(!lastResults){$('emptyGoal').textContent=t("first_complete_the_form_and_press_calculate_results");$('emptyGoal').classList.remove('hidden');return}// Цель пользователь выбирает на вкладке «Данные»; скрытое поле процента жира её не меняет.
const nextResults=estimate(true);
if(!nextResults)throw new Error(t("could_not_calculate_nutrition_targets"));
lastResults=nextResults;kbjuUnlocked=true;
renderNutrition(lastResults);setTab('nutrition');window.scrollTo({top:0,behavior:'smooth'});}catch(err){console.error(t("nutrition_calculation_error"),err);$('emptyNutrition').textContent=t("could_not_calculate_nutrition_targets_check_the_data_tab_and_try_");$('emptyNutrition').classList.remove('hidden');$('nutritionContent').classList.remove('show');setTab('nutrition')}});
function saveData(){const data={};fields.forEach(id=>data[id]=$(id).value);try{localStorage.setItem('zhirtest-form',JSON.stringify(data));localStorage.setItem('zhirtest-save','1')}catch(e){$('settingsMsg').textContent=t("your_browser_blocked_local_saving_calculations_are_still_availabl")}}
function loadData(){try{const data=JSON.parse(localStorage.getItem('zhirtest-form')||'{}');fields.forEach(id=>{if(data[id]!==undefined)$(id).value=data[id]});$('saveToggle').checked=localStorage.getItem('zhirtest-save')===null?true:localStorage.getItem('zhirtest-save')==='1'}catch(e){$('saveToggle').checked=false}}
$('saveToggle').addEventListener('change',()=>{if($('saveToggle').checked){saveData();$('settingsMsg').textContent=t("local_saving_is_on")}else{localStorage.setItem('zhirtest-save','0');localStorage.removeItem('zhirtest-form');$('settingsMsg').textContent=t("local_saving_is_off_the_saved_form_has_been_deleted")}});
$('clearBtn').addEventListener('click',()=>{if(confirm(t("delete_the_form_data_saved_on_this_device"))){localStorage.removeItem('zhirtest-form');localStorage.setItem('zhirtest-save','0');$('saveToggle').checked=false;cheatsEnabled=false;applyInputValues(getFakeValues());$('logoPreset').classList.remove('is-active');$('logoPreset').setAttribute('aria-pressed','false');$('settingsMsg').textContent=t("saved_data_cleared")}});
applyInputValues(getFakeValues());loadData();
cheatsEnabled=fields.every(id=>$(id).value===defaultValues[id]);$('logoPreset').classList.toggle('is-active',cheatsEnabled);$('logoPreset').setAttribute('aria-pressed',String(cheatsEnabled));

// Swipe navigation: horizontal carousel across the four main tabs.
(()=>{
 const tabOrder=['calc','formBody','results','goalTab','nutrition'];
 let startX=0,startY=0,startAt=0,tracking=false;
 const ignoreSelector='input,textarea,select,button,a,[contenteditable="true"],summary,details';
 document.querySelectorAll('.tab-panel').forEach(panel=>{
  panel.addEventListener('touchstart',e=>{
   if(e.touches.length!==1 || e.target.closest(ignoreSelector)) {tracking=false;return;}
   const active=document.querySelector('.tab-panel.active');
   if(panel!==active || !tabOrder.includes(panel.id.replace('tab-',''))) {tracking=false;return;}
   startX=e.touches[0].clientX; startY=e.touches[0].clientY; startAt=Date.now(); tracking=true;
  },{passive:true});
  panel.addEventListener('touchend',e=>{
   if(!tracking || !e.changedTouches.length){tracking=false;return;}
   tracking=false;
   const dx=e.changedTouches[0].clientX-startX;
   const dy=e.changedTouches[0].clientY-startY;
   if(Math.abs(dx)<65 || Math.abs(dx)<Math.abs(dy)*1.41 || Date.now()-startAt>900) return;
   const current=document.querySelector('.nav button.active')?.dataset.tab;
   const i=tabOrder.indexOf(current); if(i<0)return;
   const next=tabOrder[i+(dx<0?1:-1)];
   if(next){setTab(next);}
  },{passive:true});
  panel.addEventListener('touchcancel',()=>{tracking=false;},{passive:true});
 });
})();

(function(){for(const id of ['editBtn','editFormBodyBtn','editBodyBtn']){const b=document.getElementById(id);if(!b)continue;b.addEventListener('click',function(e){e.preventDefault();e.stopImmediatePropagation();b.classList.add('is-pressed');setTimeout(function(){b.classList.remove('is-pressed');setTab('calc')},170)},true)}})();
