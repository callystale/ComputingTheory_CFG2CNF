// test_cfg2cnf.js
// Run with: node test_cfg2cnf.js

const { CFG } = require("./cfg2cnf");

// Header Information
console.log("\nCOSC2087|COSC2725 - Computing Theory");
console.log("2025 - SEM B ");
console.log("Professor: Dr Nguyen Hieu Thao\n\n");
console.log("Le Nguyen Khuong Duy (s4026694)");
console.log("Le Phuong Ngan (s3978567)");
console.log("Truong Quoc Tri (s4010989)");



// =======================
// Example 1
// =======================
// S → A B | b
// A → a | ε
// B → b | A

console.log("\n\n\n-------------------------TEST 1------------------------------");
let cfg1 = new CFG(
  ["S", "A", "B"],
  ["a", "b"],
  "S",
  {
    "S": ["A B", "b"],
    "A": ["a", "ε"],
    "B": ["b", "A"]
  }
);
console.log("\nBefore: Is grammar 1 in CNF?", cfg1.isCNF());
let cnf1 = cfg1.convertToCNF();
console.log("\nIs grammar 1 in CNF?", cnf1.isCNF());


console.log("\n\n\n-------------------------TEST 2------------------------------");

// =======================
// Example 2 (from document, short version)
// =======================
// S → A S A | a B
// A → B | S
// B → b | ε
let cfg2 = new CFG(
  ["S", "A", "B"],
  ["a", "b"],
  "S",
  {
    "S": ["A S A", "a B"],
    "A": ["B", "S"],
    "B": ["b", "ε"]
  }
);

console.log("\nBefore: Is grammar 2 in CNF?", cfg2.isCNF());
let cnf2 = cfg2.convertToCNF();
console.log("\nAfter: Is grammar 2 in CNF?", cnf2.isCNF());

console.log("\n\n\n-------------------------TEST 3------------------------------");
// =======================
// Example 3 (walk-through case, same as document but separate)
// =======================
let cfgDoc = new CFG(
  ["S", "A", "B"],
  ["a", "b"],
  "S",
  {
    "S": ["A S A", "a B"],
    "A": ["B", "S"],
    "B": ["b", "ε"]
  }
);
console.log("\nBefore: Is document grammar  in CNF?", cfgDoc.isCNF());
let cnfDoc = cfgDoc.convertToCNF();
console.log("\nIs the document grammar in CNF?", cnfDoc.isCNF());
