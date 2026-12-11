const test=require("node:test");
const assert=require("node:assert/strict");
require("../js/finance-utils.js");
const {validDate,validateBackup,nextOccurrence}=globalThis.SmartFinanceUtils;
test("accepts real ISO dates and rejects impossible dates",()=>{assert.equal(validDate("2026-12-11"),true);assert.equal(validDate("2026-02-30"),false);assert.equal(validDate("11/12/2026"),false);});
test("weekly schedule advances seven days",()=>assert.equal(nextOccurrence("2026-12-11","weekly"),"2026-12-18"));
test("monthly schedule clamps end-of-month dates",()=>assert.equal(nextOccurrence("2026-01-31","monthly"),"2026-02-28"));
test("valid backup restores normalized data",()=>{const data=validateBackup({app:"Smart Finance",version:2,data:{transactions:[{id:"a",description:"Salary",amount:"100",type:"income",category:"Salary",date:"2026-12-01"}],budgets:[{category:"Food",amount:"500"}],recurring:[],theme:"dark"}});assert.equal(data.transactions[0].amount,100);assert.equal(data.budgets[0].amount,500);assert.equal(data.theme,"dark");});
test("rejects malformed or unsupported backups",()=>{assert.throws(()=>validateBackup({app:"Other",version:1,data:{}}));assert.throws(()=>validateBackup({app:"Smart Finance",version:2,data:{transactions:[{id:"x",description:"bad",amount:-1,type:"expense",category:"Food",date:"2026-12-01"}],budgets:[],recurring:[]}}));});