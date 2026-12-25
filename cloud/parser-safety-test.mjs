import assert from "node:assert/strict";
import {parseNotification} from "./parser.mjs";
const parse=(text,source="KB")=>parseNotification({source,text,eventId:"test-1",receivedAt:"2026-12-25T12:24:12+09:00"});
const cases=[
["출금 4,900원 잔액 300,000원",4900],
["잔액 300,000원 출금 4,900원",4900],
["스마트폰출금 1 잔액1,000,001",1],
["출금 4,90원",null],
["잔액 300,000원",null],
["결제 4,900원 5,000원",null],
["결제 USD 20 4,900원",null],
["출금 -4900원",null],
["출금 4.900원",null],
["KRW 25000",25000],
["결제 ₩4900",4900]];
for(const [text,amount] of cases) assert.equal(parse(text).amount,amount,text);
assert.ok(parse("결제 USD 20 4,900원").reviewReasons.includes("unsupported_currency"));
assert.equal(parse("결제 4900원 승차").kind,"travel");
assert.equal(parse("12/25 12:24 999000-**-***111 TESTUSER 스마트폰출금 1 잔액1,000,001").counterparty,"TESTUSER");
assert.equal(parse("APPROVAL\n12/25 12:24\nKRW 4,900\nCU","Shinhan Card").status,"review");
assert.equal(parse("출금 4900원 계좌 110-xx-1234").accountId,"110-**-1234");
console.log("16 parser safety checks passed");
