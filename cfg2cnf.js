// cfg2cnf.js
// CFG to CNF Converter in JavaScript
// Run in Node.js with: node cfg2cnf.js

class CFG {
  constructor(variables, terminals, startSymbol, productions) {
    this.variables = new Set(variables);
    this.terminals = new Set(terminals);
    this.startSymbol = startSymbol;
    this.productions = new Map();

    // Load productions
    for (let [left, rights] of Object.entries(productions)) {
      this.productions.set(left, rights.map(r => r.split(" ")));
    }
  }

  printGrammar(title) {
    console.log(`\n=== ${title} ===`);
    for (let [left, rights] of this.productions.entries()) {
      console.log(`${left} -> ${rights.map(r => r.join(" ")).join(" | ")}`);
    }
  }

  // Step 0: Add new start symbol
  addNewStart() {
    console.log("\nStep 0: Add new start symbol");
    let newStart = this.startSymbol + "_S0";
    this.variables.add(newStart);
    this.productions.set(newStart, [[this.startSymbol]]);
    this.startSymbol = newStart;
    this.printGrammar("After adding new start");
  }

  // Step 1: Remove ε-productions
  removeEpsilon() {
    console.log("\nStep 1: Remove ε-productions");
    let nullable = new Set();

    // Find nullable variables
    let changed = true;
    while (changed) {
      changed = false;
      for (let [left, rights] of this.productions.entries()) {
        for (let r of rights) {
          if (r.length === 1 && r[0] === "ε") {
            if (!nullable.has(left)) {
              nullable.add(left);
              changed = true;
            }
          } else if (r.every(s => nullable.has(s))) {
            if (!nullable.has(left)) {
              nullable.add(left);
              changed = true;
            }
          }
        }
      }
    }

    console.log("Nullable variables:", [...nullable]);

    // Generate new productions without ε
    let newProductions = new Map();
    for (let [left, rights] of this.productions.entries()) {
      let newRights = [];
      for (let r of rights) {
        let subsets = [[]];

        for (let sym of r) {
          if (nullable.has(sym)) {
            let copy = subsets.map(s => [...s]);
            subsets.forEach(s => s.push(sym));
            subsets = subsets.concat(copy);
          } else {
            subsets.forEach(s => s.push(sym));
          }
        }

        for (let s of subsets) {
          if (s.length > 0) {
            newRights.push(s);
          } else if (left === this.startSymbol) {
            // Only allow ε for the start symbol
            console.log(`Keeping ε for start symbol: ${left}`);
            newRights.push(["ε"]);
          }
        }
      }
      newProductions.set(left, newRights);
    }

    // Filter ε from non-start symbols
    for (let [left, rights] of newProductions.entries()) {
      let filtered = rights.filter(r => {
        if (r.length === 1 && r[0] === "ε" && left !== this.startSymbol) {
          console.log(`Removed ε from ${left} -> ε`);
          return false;
        }
        return true;
      });
      newProductions.set(left, filtered);
    }

    this.productions = newProductions;
    this.printGrammar("After ε-removal");
  }

  // Step 2: Remove unit productions
  removeUnit() {
    console.log("\nStep 2: Remove unit productions");
    let newProductions = new Map();

    for (let [left, rights] of this.productions.entries()) {
      let result = [];
      let visited = new Set();
      let queue = [...rights];

      while (queue.length > 0) {
        let r = queue.pop();
        if (r.length === 1 && this.variables.has(r[0])) {
          if (!visited.has(r[0])) {
            visited.add(r[0]);
            queue.push(...this.productions.get(r[0]));
          }
        } else {
          result.push(r);
        }
      }
      newProductions.set(left, result);
    }

    this.productions = newProductions;
    this.printGrammar("After unit production removal");
  }

  // Step 3: Replace terminals in mixed productions
  eliminateTerminals() {
    console.log("\nStep 3: Replace terminals in mixed productions");
    let newProductions = new Map(this.productions);

    for (let [left, rights] of this.productions.entries()) {
      let updated = [];
      for (let r of rights) {
        if (r.length > 1) {
          let newR = r.map(sym => {
            if (this.terminals.has(sym)) {
              let newVar = `X_${sym}`;
              if (!this.variables.has(newVar)) {
                this.variables.add(newVar);
                newProductions.set(newVar, [[sym]]);
                console.log(`Created ${newVar} -> ${sym}`);
              }
              return newVar;
            }
            return sym;
          });
          updated.push(newR);
        } else {
          updated.push(r);
        }
      }
      newProductions.set(left, updated);
    }

    this.productions = newProductions;
    this.printGrammar("After terminal replacement");
  }

  // Step 4: Convert to binary rules
  binarize() {
    console.log("\nStep 4: Binarize rules (reduce to 2 non-terminals max)");
    let newProductions = new Map();
    let counter = 1;

    for (let [left, rights] of this.productions.entries()) {
      let updated = [];
      for (let r of rights) {
        if (r.length <= 2) {
          updated.push(r);
        } else {
          let symbols = [...r];
          let prev = symbols.shift();
          while (symbols.length > 1) {
            let newVar = `Y${counter++}`;
            this.variables.add(newVar);
            newProductions.set(newVar, [[prev, symbols[0]]]);
            console.log(`Introduced ${newVar} -> ${prev} ${symbols[0]}`);
            prev = newVar;
            symbols.shift();
          }
          updated.push([prev, symbols[0]]);
        }
      }
      newProductions.set(left, updated);
    }

    this.productions = newProductions;
    this.printGrammar("Final CNF");
  }

  convertToCNF() {
    this.printGrammar("Initial Grammar");
    this.addNewStart();       // Step 0
    this.removeEpsilon();     // Step 1
    this.removeUnit();        // Step 2
    this.eliminateTerminals();// Step 3
    this.binarize();          // Step 4
    return this;
  }

  // Check if it is CNF
  isCNF() {
    for (let [left, rights] of this.productions.entries()) {
      for (let r of rights) {
        if (r.length === 1) {
          let sym = r[0];
          if (sym === "ε" && left === this.startSymbol) continue; // allowed
          if (this.variables.has(sym)) return false; // single variable not allowed
          if (!this.terminals.has(sym)) return false; // must be terminal
        } else if (r.length === 2) {
          if (!(this.variables.has(r[0]) && this.variables.has(r[1]))) return false;
        } else {
          return false;
        }
      }
    }
    return true;
  }
}

module.exports = { CFG };
