
# CFG to CNF Converter

This project provides a JavaScript program to convert a **Context-Free Grammar (CFG)** into **Chomsky Normal Form (CNF)** step by step, with explanations at each stage.

It was developed as part of:

```
COSC2087 | COSC2725 - Computing Theory  
Le Nguyen Khuong Duy (s4026694)  
Le Phuong Ngan (s3978567)  
Truong Quoc Tri (s4010989)  
```

---

## 📂 Project Structure

```
├── cfg2cnf.js        # Core CNF conversion logic
├── test_cfg2cnf.js   # Test cases (3 example grammars)
├── README.md         # Instructions (this file)
```

---

## 🚀 How to Run

### 1. Install Node.js

Make sure you have [Node.js](https://nodejs.org/) installed.
Check with:

```bash
node -v
```

### 2. Clone or Download this project

Put both files `cfg2cnf.js` and `test_cfg2cnf.js` in the same folder.

### 3. Run the tests

From the project folder, run:

```bash
node test_cfg2cnf.js
```

---

## 📘 Example Output

When running, the program prints:

1. The **initial grammar**.
2. Each step of conversion:

   * Step 0: Add new start symbol
   * Step 1: Remove ε-productions
   * Step 2: Remove unit productions
   * Step 3: Replace terminals in mixed productions
   * Step 4: Binarize rules (reduce to max 2 non-terminals)
3. The **final CNF grammar**.
4. Whether the grammar is in valid CNF.

---

## 🧪 Test Cases Included

* **Grammar 1**: Simple grammar with ε-productions.
* **Grammar 2**: Example from the document (with unit + ε-productions).
* **Grammar 3**: Walkthrough grammar (same as Grammar 2, shown step-by-step).

---

## 🛠 Usage: Define Your Own Grammar

You can easily define your own grammar in `test_cfg2cnf.js` like this:

```javascript
const { CFG } = require("./cfg2cnf");

// Define your grammar here
let myCFG = new CFG(
  ["S", "A", "B"],    // Variables
  ["a", "b"],         // Terminals
  "S",                // Start symbol
  {
    "S": ["A B", "b"],  // Productions
    "A": ["a", "ε"],
    "B": ["b", "A"]
  }
);

// Convert to CNF
let myCNF = myCFG.convertToCNF();

// Check CNF validity
console.log("\nIs my grammar in CNF?", myCNF.isCNF());
```

Run:

```bash
node test_cfg2cnf.js
```

---

## 🔑 Conversion Steps Mapping

| **Formal CNF Step**                                | **Program Method**     | **What it does**                                                                |
| -------------------------------------------------- | ---------------------- | ------------------------------------------------------------------------------- |
| **Step 0: Add new start symbol (S′ → S)**          | *(inside constructor)* | Ensures original start symbol never appears on RHS.                             |
| **Step 1: Remove ε-productions**                   | `removeEpsilon()`      | Eliminates nullable variables and rewrites rules without ε.                     |
| **Step 2: Remove unit productions**                | `removeUnit()`         | Removes productions of the form `A → B` where both sides are variables.         |
| **Step 3: Replace terminals in mixed productions** | `eliminateTerminals()` | Replaces terminals in longer rules with new variables, e.g. `X_a → a`.          |
| **Step 4: Binarize rules**                         | `binarize()`           | Ensures all productions have ≤ 2 variables, e.g. `A → B C D` → `A → B Y1`, etc. |
| **Final Check: CNF validity**                      | `isCNF()`              | Validates that all productions match CNF format: `A → a` or `A → BC`.           |

---

This table shows how the **theory steps** directly match the **code implementation**.

