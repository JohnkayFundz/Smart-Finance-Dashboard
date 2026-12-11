(function(root){
"use strict";
const validDate=value=>{if(typeof value!=="string"||!/^\d{4}-\d{2}-\d{2}$/.test(value))return false;const [y,m,d]=value.split("-").map(Number),parsed=new Date(y,m-1,d);return parsed.getFullYear()===y&&parsed.getMonth()===m-1&&parsed.getDate()===d;};
function validateBackup(payload){
if(!payload||payload.app!=="Smart Finance"||payload.version!==2||!payload.data||typeof payload.data!=="object")throw new Error("This is not a supported Smart Finance backup.");
const {transactions,budgets,recurring}=payload.data;
if(!Array.isArray(transactions)||!Array.isArray(budgets)||!Array.isArray(recurring||[]))throw new Error("Backup data is incomplete or invalid.");
if(transactions.length>50000||budgets.length>1000||(recurring||[]).length>1000)throw new Error("Backup contains too many records.");
const cleanTransactions=transactions.map(t=>{if(!t||typeof t.id!=="string"||typeof t.description!=="string"||!t.description.trim()||t.description.length>80||!Number.isFinite(Number(t.amount))||Number(t.amount)<=0||!["income","expense"].includes(t.type)||typeof t.category!=="string"||!validDate(t.date))throw new Error("Backup contains an invalid transaction.");return {...t,amount:Number(t.amount)};});
const cleanBudgets=budgets.map(b=>{if(!b||typeof b.category!=="string"||!Number.isFinite(Number(b.amount))||Number(b.amount)<=0)throw new Error("Backup contains an invalid budget.");return {...b,amount:Number(b.amount)};});
const cleanRecurring=(recurring||[]).map(r=>{if(!r||typeof r.id!=="string"||typeof r.description!=="string"||!r.description.trim()||r.description.length>80||!Number.isFinite(Number(r.amount))||Number(r.amount)<=0||!["income","expense"].includes(r.type)||!["weekly","monthly"].includes(r.frequency)||typeof r.category!=="string"||!validDate(r.nextDate))throw new Error("Backup contains an invalid recurring schedule.");return {...r,amount:Number(r.amount)};});
return {transactions:cleanTransactions,budgets:cleanBudgets,recurring:cleanRecurring,theme:payload.data.theme==="dark"?"dark":"light"};
}
function nextOccurrence(date,frequency){const d=new Date(date+"T00:00:00");if(frequency==="weekly")d.setDate(d.getDate()+7);else{const day=d.getDate();d.setDate(1);d.setMonth(d.getMonth()+1);const last=new Date(d.getFullYear(),d.getMonth()+1,0).getDate();d.setDate(Math.min(day,last));}return d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+String(d.getDate()).padStart(2,"0");}
root.SmartFinanceUtils={validDate,validateBackup,nextOccurrence};
})(typeof window!=="undefined"?window:globalThis);