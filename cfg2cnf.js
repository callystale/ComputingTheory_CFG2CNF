class CFGtoCNF {
    constructor(productions, startSymbol) {
        /**
         * Initialize the CFG to CNF converter
         * 
         * @param {Object} productions - Object where key is non-terminal and value is array of productions
         *                              Example: {'S': ['ASA', 'aB'], 'A': ['B', 'a'], 'B': ['b', 'ε']}
         * @param {string} startSymbol - The start symbol of the grammar
         */
        this.productions = JSON.parse(JSON.stringify(productions)); // Deep copy
        this.startSymbol = startSymbol;
        this.terminals = new Set();
        this.nonTerminals = new Set(Object.keys(productions));
        this.newSymbolCounter = 1;
        
        // Find all terminals
        for (const nonTerm in productions) {
            for (const prod of productions[nonTerm]) {
                const symbols = this.parseSymbols(prod);
                for (const symbol of symbols) {
                    if (!this.nonTerminals.has(symbol) && symbol !== 'ε') {
                        this.terminals.add(symbol);
                    }
                }
            }
        }
    }
    
    parseSymbols(production) {
        /**
         * Parse a production string into individual symbols (handles multi-character non-terminals)
         */
        const symbols = [];
        let i = 0;
        
        while (i < production.length) {
            if (production[i] === 'X' && i + 1 < production.length && production[i + 1] === '_') {
                // Multi-character non-terminal like X_a1
                let j = i + 2;
                while (j < production.length && /[a-zA-Z0-9_]/.test(production[j])) {
                    j++;
                }
                symbols.push(production.slice(i, j));
                i = j;
            } else if (production[i] === 'Y' && i + 1 < production.length && /[0-9]/.test(production[i + 1])) {
                // Multi-character non-terminal like Y1
                let j = i + 1;
                while (j < production.length && /[0-9]/.test(production[j])) {
                    j++;
                }
                symbols.push(production.slice(i, j));
                i = j;
            } else {
                // Single character symbol
                symbols.push(production[i]);
                i++;
            }
        }
        
        return symbols;
    }
    
    getNewSymbol(base = 'X') {
        /**
         * Generate a new unique non-terminal symbol
         */
        let newSymbol = `${base}${this.newSymbolCounter}`;
        this.newSymbolCounter++;
        while (this.nonTerminals.has(newSymbol)) {
            newSymbol = `${base}${this.newSymbolCounter}`;
            this.newSymbolCounter++;
        }
        this.nonTerminals.add(newSymbol);
        return newSymbol;
    }
    
    step1AddNewStartSymbol() {
        /**
         * Step 1: Add new start symbol S'
         */
        console.log("Step 1: Adding new start symbol");
        let newStart = "S'";
        if (this.nonTerminals.has(newStart)) {
            newStart = this.getNewSymbol('S_prime');
        }
        
        this.productions[newStart] = [this.startSymbol];
        this.nonTerminals.add(newStart);
        this.startSymbol = newStart;
        console.log(`New start symbol: ${newStart}`);
        this.printProductions();
    }
    
    step2aRemoveEpsilonProductions() {
        /**
         * Step 2a: Remove epsilon (null) productions
         */
        console.log("\nStep 2a: Removing epsilon productions");
        
        // Find nullable non-terminals
        const nullable = new Set();
        let changed = true;
        
        // Find all non-terminals that can produce epsilon
        while (changed) {
            changed = false;
            for (const nonTerm in this.productions) {
                if (!nullable.has(nonTerm)) {
                    for (const prod of this.productions[nonTerm]) {
                        if (prod === 'ε') {
                            nullable.add(nonTerm);
                            changed = true;
                            break;
                        } else {
                            const symbols = this.parseSymbols(prod);
                            if (symbols.every(symbol => 
                                !this.nonTerminals.has(symbol) || nullable.has(symbol))) {
                                nullable.add(nonTerm);
                                changed = true;
                                break;
                            }
                        }
                    }
                }
            }
        }
        
        console.log(`Nullable non-terminals: ${Array.from(nullable).join(', ')}`);
        
        // Generate new productions without epsilon
        const newProductions = {};
        for (const nonTerm in this.productions) {
            newProductions[nonTerm] = [];
            for (const prod of this.productions[nonTerm]) {
                if (prod !== 'ε') {
                    // Generate all possible combinations by removing nullable non-terminals
                    const combinations = this.generateCombinations(prod, nullable);
                    for (const combo of combinations) {
                        if (combo && !newProductions[nonTerm].includes(combo)) {
                            newProductions[nonTerm].push(combo);
                        }
                    }
                }
            }
        }
        
        // Handle start symbol epsilon case
        if (nullable.has(this.startSymbol)) {
            newProductions[this.startSymbol].push('ε');
        }
        
        this.productions = newProductions;
        this.printProductions();
    }
    
    generateCombinations(production, nullable) {
        /**
         * Generate all combinations by removing nullable non-terminals
         */
        const symbols = this.parseSymbols(production);
        if (symbols.length === 0) {
            return [''];
        }
        
        const combinations = [];
        const firstSymbol = symbols[0];
        const restSymbols = symbols.slice(1);
        const restCombinations = this.generateCombinations(restSymbols.join(''), nullable);
        
        for (const rest of restCombinations) {
            // Include first symbol
            combinations.push(firstSymbol + rest);
            // Exclude first symbol if it's nullable
            if (nullable.has(firstSymbol)) {
                combinations.push(rest);
            }
        }
        
        return [...new Set(combinations)]; // Remove duplicates
    }
    
    step2bRemoveUnitProductions() {
        /**
         * Step 2b: Remove unit productions (A -> B where both A and B are non-terminals)
         */
        console.log("\nStep 2b: Removing unit productions");
        
        // Find all unit productions
        const unitProductions = {};
        for (const nonTerm in this.productions) {
            unitProductions[nonTerm] = new Set();
            for (const prod of this.productions[nonTerm]) {
                if (prod.length === 1 && this.nonTerminals.has(prod)) {
                    unitProductions[nonTerm].add(prod);
                }
            }
        }
        
        // Find closure of unit productions
        let changed = true;
        while (changed) {
            changed = false;
            for (const A in unitProductions) {
                for (const B of Array.from(unitProductions[A])) {
                    for (const C of unitProductions[B]) {
                        if (!unitProductions[A].has(C)) {
                            unitProductions[A].add(C);
                            changed = true;
                        }
                    }
                }
            }
        }
        
        // Remove unit productions and add their expansions
        const newProductions = {};
        for (const nonTerm in this.productions) {
            newProductions[nonTerm] = [];
            for (const prod of this.productions[nonTerm]) {
                // Keep non-unit productions
                if (!(prod.length === 1 && this.nonTerminals.has(prod))) {
                    newProductions[nonTerm].push(prod);
                }
            }
            
            // Add expansions of unit productions
            for (const unitTarget of unitProductions[nonTerm]) {
                for (const prod of this.productions[unitTarget]) {
                    if (!(prod.length === 1 && this.nonTerminals.has(prod))) {
                        if (!newProductions[nonTerm].includes(prod)) {
                            newProductions[nonTerm].push(prod);
                        }
                    }
                }
            }
        }
        
        this.productions = newProductions;
        this.printProductions();
    }
    
    step3ReplaceTerminalsInMixedProductions() {
        /**
         * Step 3: Replace terminals in mixed productions
         */
        console.log("\nStep 3: Replacing terminals in mixed productions");
        
        const terminalReplacements = {};
        
        for (const nonTerm of Object.keys(this.productions)) {
            const newProds = [];
            for (const prod of this.productions[nonTerm]) {
                const symbols = this.parseSymbols(prod);
                
                // Check if it's a mixed production (has both terminals and non-terminals, length > 1)
                const hasTerminal = symbols.some(symbol => this.terminals.has(symbol));
                const hasNonterminal = symbols.some(symbol => this.nonTerminals.has(symbol));
                
                if (symbols.length > 1 && hasTerminal && (hasNonterminal || symbols.every(symbol => this.terminals.has(symbol)))) {
                    // Replace terminals with new non-terminals
                    let newProd = "";
                    for (const symbol of symbols) {
                        if (this.terminals.has(symbol)) {
                            if (!(symbol in terminalReplacements)) {
                                terminalReplacements[symbol] = this.getNewSymbol(`X_${symbol}`);
                                this.productions[terminalReplacements[symbol]] = [symbol];
                                this.nonTerminals.add(terminalReplacements[symbol]);
                            }
                            newProd += terminalReplacements[symbol];
                        } else {
                            newProd += symbol;
                        }
                    }
                    newProds.push(newProd);
                } else {
                    newProds.push(prod);
                }
            }
            
            this.productions[nonTerm] = newProds;
        }
        
        this.printProductions();
    }
    
    countNonTerminals(production) {
        /**
         * Count the number of non-terminals in a production
         * @param {string} production - The production string to analyze
         * @returns {number} - Number of non-terminals in the production
         */
        const symbols = this.parseSymbols(production);
        return symbols.filter(symbol => this.nonTerminals.has(symbol)).length;
    }
    
    hasMoreThanTwoNonTerminals(production) {
        /**
         * Check if a production has more than 2 non-terminals
         * @param {string} production - The production string to check
         * @returns {boolean} - True if production has more than 2 non-terminals
         */
        return this.countNonTerminals(production) > 2;
    }
    
    step4ReduceLongProductions() {
        /**
         * Step 4: Reduce productions with more than 2 non-terminals
         */
        console.log("\nStep 4: Reducing productions with more than 2 non-terminals");
        
        // First, identify productions that actually need processing
        let needsProcessing = false;
        for (const nonTerm in this.productions) {
            for (const prod of this.productions[nonTerm]) {
                if (this.hasMoreThanTwoNonTerminals(prod)) {
                    needsProcessing = true;
                    console.log(`Found production needing reduction: ${nonTerm} → ${prod} (${this.countNonTerminals(prod)} non-terminals)`);
                }
            }
        }
        
        if (!needsProcessing) {
            console.log("No productions with more than 2 non-terminals found. Step 4 complete.");
            this.printProductions();
            return;
        }
        
        // Process each non-terminal's productions
        let iterationCount = 0;
        const maxIterations = 100; // Safety limit to prevent infinite loops
        
        while (needsProcessing && iterationCount < maxIterations) {
            iterationCount++;
            console.log(`Step 4 - Iteration ${iterationCount}`);
            needsProcessing = false;
            
            for (const nonTerm of Object.keys(this.productions)) {
                const newProds = [];
                for (const prod of this.productions[nonTerm]) {
                    if (this.hasMoreThanTwoNonTerminals(prod)) {
                        needsProcessing = true;
                        
                        // Parse the production into symbols
                        const symbols = this.parseSymbols(prod);
                        const nonTerminalSymbols = symbols.filter(symbol => this.nonTerminals.has(symbol));
                        
                        if (nonTerminalSymbols.length > 2) {
                            // Create a new non-terminal for the last part
                            const newNt = this.getNewSymbol('Y');
                            
                            // Take first symbol and group the rest
                            const firstSymbol = symbols[0];
                            const restSymbols = symbols.slice(1);
                            
                            this.productions[newNt] = [restSymbols.join('')];
                            this.nonTerminals.add(newNt);
                            newProds.push(firstSymbol + newNt);
                            
                            console.log(`Reduced: ${nonTerm} → ${prod} to ${nonTerm} → ${firstSymbol + newNt} and ${newNt} → ${restSymbols.join('')}`);
                        } else {
                            newProds.push(prod);
                        }
                    } else {
                        newProds.push(prod);
                    }
                }
                this.productions[nonTerm] = newProds;
            }
            
            // Check if we still have productions that need processing
            needsProcessing = false;
            for (const nonTerm in this.productions) {
                for (const prod of this.productions[nonTerm]) {
                    if (this.hasMoreThanTwoNonTerminals(prod)) {
                        needsProcessing = true;
                        break;
                    }
                }
                if (needsProcessing) break;
            }
        }
        
        if (iterationCount >= maxIterations) {
            console.log("Warning: Maximum iterations reached in Step 4. There might be an issue with the algorithm.");
        }
        
        console.log(`Step 4 completed in ${iterationCount} iterations.`);
        this.printProductions();
    }
    
    convertToCNF() {
        /**
         * Convert CFG to CNF following all steps
         */
        console.log("Converting CFG to Chomsky Normal Form");
        console.log("=".repeat(50));
        console.log("Initial grammar:");
        this.printProductions();
        
        this.step1AddNewStartSymbol();
        this.step2aRemoveEpsilonProductions();
        this.step2bRemoveUnitProductions();
        this.step3ReplaceTerminalsInMixedProductions();
        this.step4ReduceLongProductions();
        
        console.log("\n" + "=".repeat(50));
        console.log("Final CNF Grammar:");
        this.printProductions();
        
        return this.productions;
    }
    
    printProductions() {
        /**
         * Print current productions in a readable format
         */
        const sortedKeys = Object.keys(this.productions).sort();
        for (const nonTerm of sortedKeys) {
            const productionsStr = this.productions[nonTerm].join(" | ");
            console.log(`${nonTerm} → ${productionsStr}`);
        }
        console.log();
    }
    
    isCNF() {
        /**
         * Check if current grammar is in CNF
         */
        for (const nonTerm in this.productions) {
            for (const prod of this.productions[nonTerm]) {
                // Check CNF rules
                if (prod === 'ε') {
                    if (nonTerm !== this.startSymbol) {
                        return false;
                    }
                } else if (prod.length === 1) {
                    if (!this.terminals.has(prod)) {
                        return false;
                    }
                } else if (prod.length === 2) {
                    if (!prod.split('').every(char => this.nonTerminals.has(char))) {
                        return false;
                    }
                } else {
                    return false;
                }
            }
        }
        return true;
    }
}

// Example usage and testing
if (typeof window === 'undefined') {
    // Node.js environment
    console.log("Example 1: Grammar from document");
    const productions1 = {
        'S': ['ASA', 'aB'],
        'A': ['B', 'a'],
        'B': ['b', 'ε']
    };
    
    const converter1 = new CFGtoCNF(productions1, 'S');
    const cnfGrammar1 = converter1.convertToCNF();
    console.log(`Is CNF? ${converter1.isCNF()}`);
    
    console.log("\n" + "=".repeat(70) + "\n");
    
    console.log("Example 2: Another test grammar");
    const productions2 = {
        'S': ['AB', 'a'],
        'A': ['a', 'ε'],
        'B': ['b']
    };
    
    const converter2 = new CFGtoCNF(productions2, 'S');
    const cnfGrammar2 = converter2.convertToCNF();
    console.log(`Is CNF? ${converter2.isCNF()}`);
} else {
    // Browser environment - expose to global scope
    window.CFGtoCNF = CFGtoCNF;
    console.log("CFGtoCNF class is now available in the browser!");
    console.log("Usage example:");
    console.log(`
    const productions = {
        'S': ['ASA', 'aB'],
        'A': ['B', 'a'],
        'B': ['b', 'ε']
    };
    const converter = new CFGtoCNF(productions, 'S');
    const cnfGrammar = converter.convertToCNF();
    console.log('Is CNF?', converter.isCNF());
    `);
}