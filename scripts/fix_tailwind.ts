import { Project, SyntaxKind, StringLiteral, NoSubstitutionTemplateLiteral, TemplateHead, TemplateMiddle, TemplateTail } from 'ts-morph';

const project = new Project();
project.addSourceFilesAtPaths("src/**/*.tsx");
project.addSourceFilesAtPaths("src/**/*.ts");

function processTokens(text: string): string {
    const tokens = text.split(/\s+/);
    let modified = false;
    const newTokens: string[] = [];

    for (let token of tokens) {
        if (!token) {
            newTokens.push(token);
            continue;
        }

        let original = token;
        
        // 1. Placeholder text
        if (token.startsWith('placeholder:text-')) {
            token = token.replace('placeholder:text-', 'placeholder-');
        }

        // 2. Focus border
        const focusBorderMatch = token.match(/^focus:border-(?!transparent)(.+)$/);
        if (focusBorderMatch) {
            const color = focusBorderMatch[1];
            token = `outline-none focus:border-transparent focus:ring-1 focus:ring-${color}`;
        }

        // 3. Arbitrary bg
        if (token === 'bg-[#F8F9F6]' || token === 'bg-[#FBF9F6]') token = 'bg-cream';
        if (token === 'bg-[#F7F5F0]' || token === 'bg-[#F5F2EC]') token = 'bg-sand';
        if (token === 'hover:bg-[#F7F5F0]' || token === 'hover:bg-[#F5F2EC]') token = 'hover:bg-sand';
        if (token === 'hover:bg-[#FBF9F6]' || token === 'hover:bg-[#F8F9F6]') token = 'hover:bg-cream';

        // 4. Arbitrary border
        if (token === 'border-[#EAE7E1]' || token === 'border-[#FAF7F1]' || token === 'border-[#F0EBE1]') token = 'border-stone-brand';

        // 5. Arbitrary min-w/h
        if (token === 'min-w-[32px]') token = 'min-w-8';
        if (token === 'min-h-[32px]') token = 'min-h-8';

        // 6. First child
        if (token === '[&not(:first-child)]:') token = 'not-first:';
        if (token.startsWith('[&not(:first-child)]:')) token = token.replace('[&not(:first-child)]:', 'not-first:');

        if (token !== original) {
            modified = true;
        }
        newTokens.push(token);
    }

    if (!modified) return text;

    // Reconstruct with original spacing as much as possible, though split by \s+ loses exact spaces.
    // Instead of reconstructing loosely, let's do a smart replace on the original text to preserve exact spacing.
    let updatedText = text;
    
    // We will do isolated replacements to maintain formatting.
    // We use word boundaries or lookarounds to ensure we replace whole tokens.
    
    const replacements: {from: RegExp, to: string}[] = [
        { from: /(?<=^|\s)placeholder:text-([a-zA-Z0-9-]+)(?=\s|$)/g, to: 'placeholder-$1' },
        { from: /(?<=^|\s)focus:border-(?!transparent)([a-zA-Z0-9-]+)(?=\s|$)/g, to: 'outline-none focus:border-transparent focus:ring-1 focus:ring-$1' },
        { from: /(?<=^|\s)bg-\[#(?:F8F9F6|FBF9F6)\](?=\s|$)/g, to: 'bg-cream' },
        { from: /(?<=^|\s)bg-\[#(?:F7F5F0|F5F2EC)\](?=\s|$)/g, to: 'bg-sand' },
        { from: /(?<=^|\s)hover:bg-\[#(?:F7F5F0|F5F2EC)\](?=\s|$)/g, to: 'hover:bg-sand' },
        { from: /(?<=^|\s)hover:bg-\[#(?:FBF9F6|F8F9F6)\](?=\s|$)/g, to: 'hover:bg-cream' },
        { from: /(?<=^|\s)border-\[#(?:EAE7E1|FAF7F1|F0EBE1)\](?=\s|$)/g, to: 'border-stone-brand' },
        { from: /(?<=^|\s)min-w-\[32px\](?=\s|$)/g, to: 'min-w-8' },
        { from: /(?<=^|\s)min-h-\[32px\](?=\s|$)/g, to: 'min-h-8' },
        { from: /(?<=^|\s)\[&not\(:first-child\)\]:/g, to: 'not-first:' }
    ];

    for (const r of replacements) {
        updatedText = updatedText.replace(r.from, r.to);
    }
    
    // De-duplicate any accidental double classes (like if outline-none was already there)
    // Though it's safer to just return updatedText and rely on linter.
    // Actually, one issue: focus:border-transparent can get replaced recursively? 
    // No, negative lookahead (?!transparent) prevents that.

    return updatedText;
}

let changedFilesCount = 0;

for (const sourceFile of project.getSourceFiles()) {
    let fileChanged = false;

    // Process StringLiterals
    const stringLiterals = sourceFile.getDescendantsOfKind(SyntaxKind.StringLiteral);
    for (const literal of stringLiterals) {
        const text = literal.getLiteralValue();
        const updated = processTokens(text);
        if (text !== updated) {
            literal.setLiteralValue(updated);
            fileChanged = true;
        }
    }

    // Process NoSubstitutionTemplateLiterals (e.g. `foo bar`)
    const templateLiterals = sourceFile.getDescendantsOfKind(SyntaxKind.NoSubstitutionTemplateLiteral);
    for (const literal of templateLiterals) {
        const text = literal.getLiteralValue();
        const updated = processTokens(text);
        if (text !== updated) {
            literal.setLiteralValue(updated);
            fileChanged = true;
        }
    }

    // Process TemplateHead (e.g. `foo ${var}`)
    const templateHeads = sourceFile.getDescendantsOfKind(SyntaxKind.TemplateHead);
    for (const head of templateHeads) {
        const text = head.getLiteralText();
        const updated = processTokens(text);
        if (text !== updated) {
            head.replaceWithText('`' + updated + '${');
            fileChanged = true;
        }
    }

    // Process TemplateMiddle (e.g. } foo ${ )
    const templateMiddles = sourceFile.getDescendantsOfKind(SyntaxKind.TemplateMiddle);
    for (const mid of templateMiddles) {
        const text = mid.getLiteralText();
        const updated = processTokens(text);
        if (text !== updated) {
            mid.replaceWithText('}' + updated + '${');
            fileChanged = true;
        }
    }

    // Process TemplateTail (e.g. } foo` )
    const templateTails = sourceFile.getDescendantsOfKind(SyntaxKind.TemplateTail);
    for (const tail of templateTails) {
        const text = tail.getLiteralText();
        const updated = processTokens(text);
        if (text !== updated) {
            tail.replaceWithText('}' + updated + '`');
            fileChanged = true;
        }
    }

    if (fileChanged) {
        console.log("Updated:", sourceFile.getFilePath());
        changedFilesCount++;
    }
}

project.saveSync();
console.log("Total files updated:", changedFilesCount);
