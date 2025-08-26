#!/usr/bin/env node

/**
 * @file ucdGenerate.js
 * 
 * Generate Unicode Character Database C code from UCD data and templates.
 * Converted from ucdGenerate.tcl to use JavaScript and JSON data.
 */

import { readFileSync, writeFileSync, existsSync } from 'fs';
import { join } from 'path';
import { properties } from './coatlUcd_propertyTypes.js';
import { classes, classes_nocase, symbols } from './coatlUcd_regc_ucd.js';

const outroot = "..";
const version = "13.0.0";
const ucdroot = `./ucd${version}`;
const datafile = `./coatlUcd${version}.data.json`;

// Check if required files exist
if (!existsSync(datafile)) {
    console.error(`Error: Data file ${datafile} not found. Run ucdParse.js first.`);
    process.exit(1);
}

if (!existsSync(ucdroot)) {
    console.error(`Error: UCD directory ${ucdroot} not found`);
    process.exit(1);
}

/**
 * Load template file and parse template sections
 */
function loadTemplates(filename) {
    if (!existsSync(filename)) {
        console.error(`Template file ${filename} not found`);
        return {};
    }
    
    const content = readFileSync(filename, 'utf8');
    const templates = {};
    
    // Use a more sophisticated approach to handle nested braces
    // First, split into sections by finding section headers
    // Use a more specific regex to avoid matching programming keywords like "int"
    const sections = content.split(/^([a-zA-Z_][a-zA-Z0-9_]*)\s*\r?\n(?=\{)/gm);
    
    for (let i = 1; i < sections.length; i += 2) {
        const sectionName = sections[i];
        const sectionContent = sections[i + 1];
        
        if (sectionContent && sectionContent.startsWith('{')) {
            // Find the matching closing brace
            let braceLevel = 0;
            let endIndex = -1;
            
            for (let j = 0; j < sectionContent.length; j++) {
                // Skip escaped braces (preceded by backslash)
                if (j > 0 && sectionContent[j - 1] === '\\') {
                    continue;
                }
                
                // Skip template variables ${...} by not counting their braces
                if (sectionContent[j] === '$' && j + 1 < sectionContent.length && sectionContent[j + 1] === '{') {
                    // Find the end of the template variable
                    let varEnd = sectionContent.indexOf('}', j + 2);
                    if (varEnd !== -1) {
                        j = varEnd; // Skip to the closing brace
                        // Continue will skip processing this closing brace
                        continue;
                    }
                }
                
                if (sectionContent[j] === '{') {
                    braceLevel++;
                } else if (sectionContent[j] === '}') {
                    braceLevel--;
                    if (braceLevel === 0) {
                        endIndex = j;
                        break;
                    }
                }
            }
            
            if (endIndex !== -1) {
                // Extract content between the braces
                const extractedContent = sectionContent.substring(1, endIndex);
                templates[sectionName] = extractedContent;
            }
        }
    }
    

    
    return templates;
}

/**
 * Simple template substitution (similar to Tcl's subst)
 * Replaces ${var} and $var patterns with values from context
 */
function substitute(template, context) {
    if (!template || typeof template !== 'string') {
        console.warn('Invalid template:', template);
        return '';
    }
    return template.replace(/\$\{(\w+)\}|\$(\w+)/g, (match, braced, unbraced) => {
        const varName = braced || unbraced;
        return context[varName] !== undefined ? context[varName] : match;
    });
}

/**
 * Capitalize first letter of string
 */
function capitalize(str) {
    return str.charAt(0).toUpperCase() + str.slice(1);
}

/**
 * Convert string to title case (first letter uppercase, rest lowercase)
 */
function toTitleCase(str) {
    return str.charAt(0).toUpperCase() + str.slice(1).toLowerCase();
}

/**
 * Parse property aliases from PropertyAliases.txt
 */
function parsePropertyAliases() {
    const filePath = `${ucdroot}/PropertyAliases.txt`;
    const content = readFileSync(filePath, 'utf8');
    const lines = content.split('\n');
    
    const propertyAliases = {};
    
    for (const line of lines) {
        const trimmed = line.trim();
        
        // Skip blank lines and comments
        if (!trimmed || trimmed.startsWith('#')) continue;
        
        // Semicolon-separated list of property aliases
        const aliases = trimmed.split(';').map(alias => alias.trim());
        
        // Map each alias to the full list
        for (const alias of aliases) {
            propertyAliases[alias] = aliases;
        }
    }
    
    return propertyAliases;
}

/**
 * Generate property enum values and aliases
 */
function generatePropertiesEnum(propertyAliases, templates) {
    let values = "";
    let number = 0;
    
    for (const [property, info] of Object.entries(properties)) {
        if (info.type === "deprecated") continue;
        
        number++;
        
        const Property = capitalize(property);
        const PROPERTY = property.toUpperCase();
        
        const aliases = [];
        const ALIASES = [];
        
        if (propertyAliases[property]) {
            for (const alias of propertyAliases[property]) {
                const ALIAS = alias.toUpperCase();
                aliases.push(substitute(templates.propertyAlias, { alias }));
                if (!ALIASES.includes(ALIAS)) {
                    ALIASES.push(ALIAS);
                }
            }
        }
        
        const aliasesStr = aliases.join(", ");
        values += substitute(templates.propertiesEnumValue, {
            Property, PROPERTY, property, number, aliases: aliasesStr
        });
        
        // Generate aliases
        for (const ALIAS of ALIASES) {
            if (ALIAS === PROPERTY) continue;
            values += substitute(templates.propertiesEnumAlias, {
                PROPERTY, ALIAS
            });
        }
    }
    
    return substitute(templates.propertiesEnum, { values, number });
}

/**
 * Format array values with property-specific line wrapping (matching Tcl output exactly)
 */
function formatArrayValues(values, elementsPerLine = 8) {
    if (values.length === 0) return "";
    
    let result = ""; // Don't start with newline - let Tcl-style logic handle it
    let nb = 0;
    for (const value of values) {
        if ((nb % elementsPerLine) === 0) {
            // Wrap line.
            result += "\n    "; // Newline + 4-space indentation
        }
        result += value + ", ";
        nb++;
    }
    result += "\n"; // End with newline only
    return result;
}

function formatUcdValues(values) {
    if (values.length === 0) return "";
    
    let result = "\n"; // Start with newline after opening brace
    for (let i = 0; i < values.length; i++) {
        if (i % 16 === 0) { // 16 elements per line for numeric values
            if (i > 0) result += ", \n"; // Add comma, space and newline for subsequent lines
            result += " ".repeat(4); // 4-space indentation
        } else {
            result += ", ";
        }
        result += values[i];
    }
    result += ", \n"; // Add trailing comma and space to match Tcl output exactly
    return result;
}

function formatEnumValues(values) {
    if (values.length === 0) return "";
    
    let result = "\n"; // Start with newline after opening brace
    for (let i = 0; i < values.length; i++) {
        if (i % 4 === 0) { // 4 elements per line for enum values
            if (i > 0) result += ", \n";
            result += " ".repeat(4); // 4-space indentation
        } else {
            result += ", ";
        }
        result += values[i];
    }
    result += ", \n"; // Add trailing comma and space to match Tcl output exactly
    return result;
}

/**
 * Process class criteria to generate character and range arrays
 */
function processClassCriteria(criteria, propertyValues) {
    const charValues = [];
    const rangeValues = [];
    
    // Handle single character
    if (criteria.char) {
        const charCode = criteria.char.charCodeAt(0);
        charValues.push(`0x${charCode.toString(16).toUpperCase().padStart(4, '0')}`);
    }
    
    // Handle multiple character ranges (like xdigit)
    if (criteria.range && Array.isArray(criteria.range)) {
        for (const rangePair of criteria.range) {
            const [start, end] = rangePair;
            const startCode = start.charCodeAt(0);
            const endCode = end.charCodeAt(0);
            rangeValues.push(
                `0x${startCode.toString(16).toUpperCase().padStart(4, '0')}`,
                `0x${endCode.toString(16).toUpperCase().padStart(4, '0')}`
            );
        }
    }
    
        // Handle property-based criteria  
    if (criteria.property) {
        for (const [property, regex] of Object.entries(criteria.property)) {
            const propValues = propertyValues[property];
            if (!propValues) {
                console.warn(`Property ${property} not found in data`);
                continue;
            }
            
            let match = false;
            let lastCp = 0;
            
            // Convert hex string keys to numbers and sort, ensuring we include 0x0000
            const allEntries = Object.entries(propValues)
                .map(([cp, value]) => [parseInt(cp, 16), value])
                .sort(([a], [b]) => a - b);
            
            // Add a sentinel entry to ensure we process the final range
            allEntries.push([0x110000, '']); // Beyond Unicode range
            
            for (const [cp, value] of allEntries) {
                const isMatch = regex.test(value);
                
                if (isMatch && !match) {
                    // Start of a matching range
                    lastCp = cp;
                    match = true;
                } else if (match && (!isMatch || cp >= 0x110000)) {
                    // End of a matching range
                    if (cp - lastCp === 1) {
                        // Single character
                        charValues.push(`0x${lastCp.toString(16).toUpperCase().padStart(4, '0')}`);
                    } else {
                        // Range of characters
                        const endCp = cp >= 0x110000 ? 'COL_CHAR_MAX' : 
                                     `0x${(cp - 1).toString(16).toUpperCase().padStart(4, '0')}`;
                        rangeValues.push(
                            `0x${lastCp.toString(16).toUpperCase().padStart(4, '0')}`,
                            endCp
                        );
                    }
                    match = false;
                }
            }
        }
    }
    
    return { charValues, rangeValues };
}

/**
 * Generate property value enums
 */
function generatePropertyEnums(templates) {
    let result = "";
    
    // First need to parse PropertyValueAliases.txt to get enum values
    const filePath = `${ucdroot}/PropertyValueAliases.txt`;
    const content = readFileSync(filePath, 'utf8');
    const lines = content.split('\n');
    
    const updatedProperties = JSON.parse(JSON.stringify(properties));
    
    // Parse PropertyValueAliases.txt
    for (const line of lines) {
        let [lineContent, comment] = line.split('#');
        lineContent = lineContent.trim();
        
        if (!lineContent) continue;
        
        const parts = lineContent.split(';').map(p => p.trim());
        const property = parts[0];
        
        if (!updatedProperties[property] || updatedProperties[property].type !== 'enum') {
            continue;
        }
        
        // Special case: don't define OR-ed General Category values
        if (property === 'gc' && comment) {
            continue;
        }
        
        const aliases = parts.slice(1).filter(alias => alias);
        
        if (!updatedProperties[property].values) {
            updatedProperties[property].values = [];
        }
        updatedProperties[property].values.push(aliases);
    }
    
    // Generate enums
    for (const [property, info] of Object.entries(updatedProperties)) {
        if (info.type !== 'enum' || !info.values) continue;
        
        const Property = capitalize(property);
        const PROPERTY = property.toUpperCase();
        const padding = ' '.repeat(Math.max(0, 9 - property.length));
        
        let values = "";
        let number = 0;
        
        for (const valueAliases of info.values) {
            number++;
            
            const aliases = [];
            const ALIASES = [];
            
            for (const alias of valueAliases) {
                const ALIAS = alias.toUpperCase().replace(/[.\-]/g, '_');
                const formattedAlias = substitute(templates.propertyValueAlias, { alias });
                
                // Deduplicate both aliases and ALIASES arrays
                if (!aliases.includes(formattedAlias)) {
                    aliases.push(formattedAlias);
                }
                if (!ALIASES.includes(ALIAS)) {
                    ALIASES.push(ALIAS);
                }
            }
            
            const value = aliases[0] || '';
            const VALUE = ALIASES[0] || '';
            const aliasesStr = aliases.join(", ");
            
            values += substitute(templates.propertyEnumValue, {
                aliases: aliasesStr, PROPERTY, VALUE, number
            });
            
            // Generate aliases
            for (const ALIAS of ALIASES) {
                if (ALIAS === VALUE) continue;
                values += substitute(templates.propertyEnumAlias, {
                    PROPERTY, ALIAS, VALUE
                });
            }
        }
        
        result += substitute(templates.propertyEnum, {
            property, Property, PROPERTY, values, number, padding
        }) + '\n';
    }
    
    return result;
}

/**
 * Main generation function
 */
function main() {
    console.log('Loading data...');
    
    // Load parsed UCD data from JSON
    const ucdData = JSON.parse(readFileSync(datafile, 'utf8'));
    const { propertyValues, lastCp } = ucdData;
    
    // Parse property aliases
    const propertyAliases = parsePropertyAliases();
    
    console.log('Generating UCD Properties header...');
    
    ///////////////////////////////////////////////////////////////////////////
    // Generate coatlUcdProperties.h
    ///////////////////////////////////////////////////////////////////////////
    
    const propTemplates = loadTemplates('coatlUcdProperties.tmpl.h');
    
    let propContent = '';
    if (propTemplates.header) {
        propContent += substitute(propTemplates.header, {});
    }
    if (propTemplates.ucdPropertiesGroupBegin) {
        propContent += '\n' + substitute(propTemplates.ucdPropertiesGroupBegin, {}) + '\n';
    }
    
    // Generate properties enum
    propContent += generatePropertiesEnum(propertyAliases, propTemplates);
    
    // Generate property value enums
    propContent += '\n' + generatePropertyEnums(propTemplates);
    
    if (propTemplates.ucdPropertiesGroupEnd) {
        propContent += substitute(propTemplates.ucdPropertiesGroupEnd, {}) + '\n';
    }
    if (propTemplates.footer) {
        propContent += substitute(propTemplates.footer, {}) + '\n';
    }
    
    writeFileSync(join(outroot, 'coatlUcdProperties.h'), propContent);
    
    console.log('Generating UCD header and implementation...');
    
    ///////////////////////////////////////////////////////////////////////////
    // Generate coatlUcd.h and coatlUcd.c
    ///////////////////////////////////////////////////////////////////////////
    
    const ucdTemplates = loadTemplates('coatlUcd.tmpl.h');
    
    // Generate header file
    let headerContent = '';
    if (ucdTemplates.header) {
        headerContent += substitute(ucdTemplates.header, {}) + '\n';
    }
    if (ucdTemplates.ucdPropertyAccessorsGroupBegin) {
        headerContent += substitute(ucdTemplates.ucdPropertyAccessorsGroupBegin, {}) + '\n';
    }
    
    // Generate accessor declarations  
    for (const [property, info] of Object.entries(properties)) {
        if (['deprecated', 'name'].includes(info.type)) continue;
        
        const Property = capitalize(property);
        const PROPERTY = property.toUpperCase();
        const padding = ' '.repeat(Math.max(0, 6 - property.length));
        
        const type = info.type;
        const context = { Property, PROPERTY, property, padding, type };
        
        if (type === 'enumList') {
            const elementProperty = info.enumType;
            const ElementProperty = capitalize(elementProperty);
            const ELEMENT_PROPERTY = elementProperty.toUpperCase();
            
            // Get correct value count from PropertyValueAliases.txt (same as generatePropertyEnums)
            let nbValues = 256; // fallback
            
            if (properties[elementProperty] && properties[elementProperty].type === 'enum') {
                const filePath = `${ucdroot}/PropertyValueAliases.txt`;
                const content = readFileSync(filePath, 'utf8');
                const lines = content.split('\n');
                
                let valueCount = 0;
                for (const line of lines) {
                    let [lineContent, comment] = line.split('#');
                    lineContent = lineContent.trim();
                    
                    if (!lineContent) continue;
                    
                    const parts = lineContent.split(';').map(p => p.trim());
                    if (parts[0] === elementProperty) {
                        // Special case: don't count OR-ed General Category values
                        if (elementProperty === 'gc' && comment) continue;
                        valueCount++;
                    }
                }
                
                if (valueCount > 0) {
                    nbValues = valueCount;
                }
            }
            
            const valueType = nbValues < 256 ? "char" : nbValues < 65536 ? "short" : "int";
            
            // console.log(`Debug: ${elementProperty} has ${nbValues} values, using ${valueType}`);
            
            Object.assign(context, { 
                elementProperty, ElementProperty, ELEMENT_PROPERTY, 
                nbValues, valueType 
            });
        }
        
        const templateName = `propertyAccessor_${type}`;
        if (ucdTemplates[templateName]) {
            headerContent += substitute(ucdTemplates[templateName], context) + '\n';
        } else {
            console.warn(`Missing template: ${templateName}`);
        }
    }
    
    // Generate accessor aliases
    for (const [property, info] of Object.entries(properties)) {
        if (['deprecated', 'name'].includes(info.type)) continue;
        
        const Property = capitalize(property);
        const PROPERTY = property.toUpperCase();
        const type = info.type;
        
        if (propertyAliases[property]) {
            for (const alias of propertyAliases[property]) {
                const Alias = capitalize(alias);
                const ALIAS = alias.toUpperCase();
                
                if (alias === property || Alias === Property) continue;
                
                const context = { Property, PROPERTY, Alias, ALIAS, alias, property, type };
                
                // Add type-specific context for enumList
                if (type === 'enumList') {
                    const elementProperty = info.enumType;
                    const ElementProperty = capitalize(elementProperty);
                    const ELEMENT_PROPERTY = elementProperty.toUpperCase();
                    Object.assign(context, { 
                        elementProperty, ElementProperty, ELEMENT_PROPERTY
                    });
                }
                
                if (type === 'enumList') {
                    if (ucdTemplates.propertyAccessorAliasEnumList) {
                        headerContent +=  substitute(ucdTemplates.propertyAccessorAliasEnumList, context) + '\n';
                    }
                } else if (type === 'mcp') {
                    if (ucdTemplates.propertyAccessorAliasList) {
                        headerContent +=  substitute(ucdTemplates.propertyAccessorAliasList, context) + '\n';
                    }
                } else {
                    if (ucdTemplates.propertyAccessorAlias) {
                        headerContent +=  substitute(ucdTemplates.propertyAccessorAlias, context) + '\n';
                    }
                }
            }
        }
    }
    
    if (ucdTemplates.ucdPropertyAccessorsGroupEnd) {
        headerContent +=  substitute(ucdTemplates.ucdPropertyAccessorsGroupEnd, {}) + '\n';
    }
    if (ucdTemplates.footer) {
        headerContent +=  substitute(ucdTemplates.footer, {}) + '\n';
    }
    
    writeFileSync(join(outroot, 'coatlUcd.h'), headerContent);
    
    // Generate implementation file (simplified version)
    const implTemplates = loadTemplates('coatlUcd.tmpl.c');
    let implContent = '';
    if (implTemplates.header) {
        implContent += substitute(implTemplates.header, {}) + '\n';
    }
    if (implTemplates.ucdCompiledDataGroupBegin) {
        implContent += substitute(implTemplates.ucdCompiledDataGroupBegin, {}) + '\n';
    }
    
    // Generate data arrays (following same order as properties)
    for (const [property, info] of Object.entries(properties)) {
        if (!info || ['deprecated', 'name'].includes(info.type)) continue;
        
        // Find the property in parsed data (exact match first, then case-insensitive)
        let ranges = propertyValues[property];
        if (!ranges) {
            // Try to find case-insensitive match
            const propertyKey = Object.keys(propertyValues).find(key => 
                key.toLowerCase() === property.toLowerCase()
            );
            if (propertyKey) {
                ranges = propertyValues[propertyKey];
            }
        }
        if (!ranges) {
            console.warn(`Property ${property} not found in parsed data`);
            continue;
        }
        
        const Property = capitalize(property);
        const PROPERTY = property.toUpperCase();
        const padding = ' '.repeat(Math.max(0, 6 - property.length));
        
        // Generate ranges array
        const rangeEntries = Object.keys(ranges).slice(1); // Skip first entry (0x0000)
        const rangesStr = formatArrayValues(rangeEntries);
        const nbRanges = rangeEntries.length + 1;
        
        const context = {
            property, Property, PROPERTY, padding,
            ranges: rangesStr, nbRanges
        };
        
        if (info.type === 'boolean' && implTemplates.rangeBooleanVar) {
            implContent += substitute(implTemplates.rangeBooleanVar, context) + '\n';
        } else if (implTemplates.rangeVar) {
            implContent += substitute(implTemplates.rangeVar, context) + '\n';
        }
        
        if (implTemplates.nbRangeConstant) {
            implContent += substitute(implTemplates.nbRangeConstant, context) + '\n';
        }
        
        // Generate UCD_VALUE_0_ define for boolean properties
        if (info.type === 'boolean' && implTemplates.valueBooleanVar) {
            // Get the first value (value at codepoint 0x0000) and convert to integer
            const rawValue = ranges['0x0000'] || 0;
            const value0 = (rawValue === 'Y' || rawValue === 1) ? 1 : 0;
            const booleanContext = { ...context, value0 };
            implContent += substitute(implTemplates.valueBooleanVar, booleanContext) + '\n';
        }
        
        // Generate value arrays based on property type
        if (info.type === 'cp' && implTemplates.valueCpVar) {
            // Single-codepoint property values
            const allValues = Object.values(ranges);
            const valuesStr = formatUcdValues(allValues);
            const cpContext = { ...context, values: valuesStr };
            implContent += substitute(implTemplates.valueCpVar, cpContext) + '\n';
        } else if (info.type === 'enum' && implTemplates.valueEnumVar) {
            // Enum property values
            const allValues = Object.values(ranges).map(val => {
                if (typeof val === 'string') {
                    return substitute(implTemplates.enumValue, { 
                        PROPERTY, VALUE: val.toUpperCase().replace(/[.\-]/g, '_') 
                    });
                }
                return val;
            });
            const valuesStr = formatEnumValues(allValues); // Use formatEnumValues for enum properties
            const enumContext = { ...context, values: valuesStr };
            implContent += substitute(implTemplates.valueEnumVar, enumContext) + '\n';
        } else if (['numeric', 'string', 'mcp', 'enumList'].includes(info.type) && implTemplates.valueAtomVar) {
            // Properties that use atom arrays - implement correct Tcl algorithm
            // All property types (including MCP) use the same sorted atom approach
            // Get unique values exactly like Tcl's lsort -unique behavior
            // Need value-based comparison, not reference-based (Set compares arrays by reference)
            const allValues = Object.values(ranges);
            const uniqueMap = new Map();
            
            // Create a value-based unique map using Tcl-compatible string format
            for (const value of allValues) {
                let key;
                if (Array.isArray(value)) {
                    if (info.type === 'enumList') {
                        // For enumList, use space-separated string format (e.g., "Arab Copt")
                        key = value.join(' ');
                    } else {
                        // For mcp types, use hex format (e.g., "0x0073 0x0073")
                        key = value.map(v => `0x${v.toString(16).toUpperCase().padStart(4, '0')}`).join(' ');
                    }
                } else {
                    key = String(value);
                }
                if (!uniqueMap.has(key)) {
                    uniqueMap.set(key, value);
                }
            }
            
            // Sort unique values to exactly match Tcl's lsort -unique behavior
            // CRITICAL: Use the same string format as Tcl for sorting!
            const uniqueValues = Array.from(uniqueMap.values()).sort((a, b) => {
                // Convert to Tcl-compatible string format
                let aStr, bStr;
                if (Array.isArray(a)) {
                    aStr = info.type === 'enumList' 
                        ? a.join(' ') 
                        : a.map(v => `0x${v.toString(16).toUpperCase().padStart(4, '0')}`).join(' ');
                } else {
                    aStr = String(a);
                }
                if (Array.isArray(b)) {
                    bStr = info.type === 'enumList' 
                        ? b.join(' ') 
                        : b.map(v => `0x${v.toString(16).toUpperCase().padStart(4, '0')}`).join(' ');
                } else {
                    bStr = String(b);
                }
                
                // Lexicographic string comparison (what Tcl's lsort does)
                if (aStr < bStr) return -1;
                if (aStr > bStr) return 1;
                return 0;
            });
            
            // Implement Tcl's indexing scheme exactly (lines 372-386 in ucdGenerate.tcl)
            const valueToIndex = new Map();
            let nb = 0;
            for (const value of uniqueValues) {
                // Use Tcl-compatible key for Map lookup
                let mapKey;
                if (Array.isArray(value)) {
                    mapKey = info.type === 'enumList' 
                        ? value.join(' ') 
                        : value.map(v => `0x${v.toString(16).toUpperCase().padStart(4, '0')}`).join(' ');
                } else {
                    mapKey = value;
                }
                valueToIndex.set(mapKey, nb);
                nb++; // Always increment by 1 first
                
                // Apply Tcl's property-specific logic
                if (info.type === 'numeric' || info.type === 'string') {
                    // No additional increment for numeric/string types
                } else {
                    // For other types (mcp, enumList), increment by length if not "0"
                    if (value !== 0 && value !== "0") {
                        const length = Array.isArray(value) ? value.length : 1;
                        nb += length;
                    }
                }
            }
            
            const atomIndices = Object.values(ranges).map(val => {
                let mapKey;
                if (Array.isArray(val)) {
                    mapKey = info.type === 'enumList' 
                        ? val.join(' ') 
                        : val.map(v => `0x${v.toString(16).toUpperCase().padStart(4, '0')}`).join(' ');
                } else {
                    mapKey = val;
                }
                return valueToIndex.get(mapKey);
            });
            const valuesStr = formatUcdValues(atomIndices);
            
            // Determine value type based on maximum index value (like Tcl does)
            let valueType;
            const maxIndex = Math.max(...Array.from(valueToIndex.values()));
            
            if (info.type === 'numeric') {
                valueType = uniqueValues.length > 127 ? 'short' : 'char';
            } else if (info.type === 'enumList') {
                // For enumList, type should be based on maximum index value
                // Since enumList can have compound values that increment nb by their length,
                // the max index can be much larger than the number of unique values
                valueType = maxIndex > 255 ? 'short' : 'char';
            } else if (info.type === 'mcp') {
                // MCP properties typically use short for the indices
                valueType = 'short';
            } else {
                valueType = uniqueValues.length > 127 ? 'short' : 'char';
            }
            
            const atomContext = { ...context, values: valuesStr, valueType };
            implContent += substitute(implTemplates.valueAtomVar, atomContext) + '\n';
            
            // Generate atom array
            const atomTemplateName = info.type === 'enumList' ? 'atomEnumVar' : 'atomVar';
            if (implTemplates[atomTemplateName]) {
                let atomsStr = '';
                let atomType = 'char *';
                
                if (info.type === 'numeric' || info.type === 'string') {
                    atomType = 'char * const';
                    atomsStr = formatArrayValues(uniqueValues.map(val => `"${val}"`), 8);
                } else if (info.type === 'enumList') {
                    // For enumList atoms, type is based on underlying enum count, not value indices
                    const elementProperty = info.enumType;
                    const nbEnumValues = elementProperty === 'sc' ? 157 : 256; // SC enum has 157 values
                    const enumValueType = nbEnumValues < 256 ? 'char' : nbEnumValues < 65536 ? 'short' : 'int';
                    atomType = `unsigned ${enumValueType}`;
                    
                    // Handle enum list atoms - build flat array like Tcl does (lines 460-478)
                    const flatElements = [];
                    for (const val of uniqueValues) {
                        if (Array.isArray(val)) {
                            // Add each individual enum constant for array values
                            for (const v of val) {
                                flatElements.push(`COATL_UCD_${info.enumType?.toUpperCase()}_${v.toUpperCase()}`);
                            }
                        } else {
                            // Add single enum constant for string values
                            flatElements.push(`COATL_UCD_${info.enumType?.toUpperCase()}_${val.toUpperCase()}`);
                        }
                        // Always add terminator after each complete value
                        flatElements.push('0');
                    }
                    atomsStr = formatArrayValues(flatElements, 4);
                } else if (info.type === 'mcp') {
                    atomType = 'int';
                    // Handle MCP atoms - build flat array of individual elements like Tcl does
                    const flatElements = [];
                    for (const val of uniqueValues) {
                        if (Array.isArray(val)) {
                            // Array elements are codepoints - convert to hex
                            for (const v of val) {
                                if (v < 0) {
                                    flatElements.push(v); // Negative numbers stay decimal
                                } else {
                                    flatElements.push(`0x${v.toString(16).toUpperCase().padStart(4, '0')}`);
                                }
                            }
                        } else if (val !== 0) {
                            // Single values are indices/small integers - keep decimal (negative or positive)
                            flatElements.push(val);
                        }
                        // Always add terminator
                        flatElements.push(0);
                    }
                    atomsStr = formatArrayValues(flatElements, 16);
                }
                
                const atomVarContext = { ...context, atoms: atomsStr, atomType, valueType };
                
                // Add ElementProperty context for enumList atoms (needed for @see Coatl_Ucd_${ElementProperty} comment)
                if (info.type === 'enumList') {
                    const elementProperty = info.enumType;
                    const ElementProperty = capitalize(elementProperty);
                    const ELEMENT_PROPERTY = elementProperty.toUpperCase();
                    
                    // Override valueType for enumList atoms (template uses ${valueType})
                    const nbEnumValues = elementProperty === 'sc' ? 157 : 256;
                    const enumValueType = nbEnumValues < 256 ? 'char' : nbEnumValues < 65536 ? 'short' : 'int';
                    
                    atomVarContext.elementProperty = elementProperty;
                    atomVarContext.ElementProperty = ElementProperty;
                    atomVarContext.ELEMENT_PROPERTY = ELEMENT_PROPERTY;
                    atomVarContext.valueType = enumValueType; // Override for template
                }
                
                implContent += substitute(implTemplates[atomTemplateName], atomVarContext) + '\n';
            }
        }
    }
    
    if (implTemplates.ucdCompiledDataGroupEnd) {
        implContent += substitute(implTemplates.ucdCompiledDataGroupEnd, {}) + '\n';
    }
    
    // Generate UCD Property Accessors section
    if (implTemplates.ucdPropertyAccessorsGroupBegin) {
        implContent += substitute(implTemplates.ucdPropertyAccessorsGroupBegin, {}) + '\n';
    }
    
    // Generate accessor functions for each property
    for (const [property, info] of Object.entries(properties)) {
        if (!info || ['deprecated', 'name'].includes(info.type)) continue;
        
        const Property = capitalize(property);
        const PROPERTY = property.toUpperCase();
        const padding = ' '.repeat(Math.max(0, 6 - property.length));
        
        const type = info.type;
        const templateName = `propertyAccessor_${type}`;
        
        if (implTemplates[templateName]) {
            const context = { property, Property, PROPERTY, padding };
            
            // Add additional context for specific types
            if (type === 'enumList') {
                const elementProperty = info.enumType;
                const ElementProperty = capitalize(elementProperty);
                const ELEMENT_PROPERTY = elementProperty.toUpperCase();
                
                const nbValues = properties[elementProperty]?.values?.length || 0;
                const valueType = nbValues < 256 ? 'char' : nbValues < 65536 ? 'short' : 'int';
                
                context.elementProperty = elementProperty;
                context.ElementProperty = ElementProperty;
                context.ELEMENT_PROPERTY = ELEMENT_PROPERTY;
                context.valueType = valueType;
            }
            
            implContent += substitute(implTemplates[templateName], context) + '\n';
        }
    }
    
    if (implTemplates.ucdPropertyAccessorsGroupEnd) {
        implContent += substitute(implTemplates.ucdPropertyAccessorsGroupEnd, {}) + '\n';
    }
    
    if (implTemplates.footer) {
        implContent += substitute(implTemplates.footer, {}) + '\n';
    }
    
    writeFileSync(join(outroot, 'coatlUcd.c'), implContent);
    
    console.log('Generating regex locale...');
    
    ///////////////////////////////////////////////////////////////////////////
    // Generate regc_ucd.c
    ///////////////////////////////////////////////////////////////////////////
    
    const regexTemplates = loadTemplates('regc_ucd.tmpl.c');
    let regexContent = '';
    if (regexTemplates.header) {
        regexContent += substitute(regexTemplates.header, {}) + '\n';
    }
    
    // Generate procedure declarations
    for (const className of Object.keys(classes)) {
        if (regexTemplates.procDecl) {
            regexContent += substitute(regexTemplates.procDecl, { class: className }) + '\n';
        }
    }
    if (regexTemplates.headerEnd) {
        regexContent += substitute(regexTemplates.headerEnd, {}) + '\n';
    }
    
    // Generate symbol information
    let symbolInfos = "";
    for (const [symbol, char] of Object.entries(symbols)) {
        let charCode = char.charCodeAt(0);
        let displayChar = char;
        
        if (charCode < 0x20) {
            displayChar = `\\x${charCode.toString(16).toUpperCase().padStart(2, '0')}`;
        } else {
            switch (char) {
                case '\\':
                case "'":
                case '"':
                    displayChar = '\\' + char;
                    break;
            }
        }
        
        const padding = ' '.repeat(Math.max(0, 23 - symbol.length));
        if (regexTemplates.symbolInfo) {
            symbolInfos += substitute(regexTemplates.symbolInfo, {
                symbol, char: displayChar, padding
            });
        }
    }
    if (regexTemplates.symbols) {
        regexContent += substitute(regexTemplates.symbols, { symbolInfos }) + '\n';
    }
    
    // Generate class information table FIRST (correct order)
    let classInfos = "";
    for (const [className] of Object.entries(classes)) {
        const CLASS = className.toUpperCase();
        const classNocase = classes_nocase[className] || className;
        const padding = ' '.repeat(Math.max(0, 6 - className.length));
        
        if (regexTemplates.classInfo) {
            classInfos += substitute(regexTemplates.classInfo, {
                class: className, CLASS, classNocase, padding
            });
        }
    }
    if (regexTemplates.classes) {
        regexContent += substitute(regexTemplates.classes, { classInfos }) + '\n';
    }
    
    // Generate character data for each class AFTER class table
    for (const [className, criteria] of Object.entries(classes)) {
        const CLASS = className.toUpperCase();
        const padding = ' '.repeat(Math.max(0, 6 - className.length));
        
        const { charValues, rangeValues } = processClassCriteria(criteria, propertyValues);
        
        // Clean up debug output
        // if (className === 'word') {
        //     console.log(`Debug ${className}: ${Math.floor(rangeValues.length / 2)} ranges, ${charValues.length} chars`);
        // }
        
        // Generate character array
        const nbChars = charValues.length;
        if (nbChars > 0) {
            const chars = formatArrayValues(charValues);
            
            if (regexTemplates.charVar) {
                regexContent += substitute(regexTemplates.charVar, { 
                    class: className, chars 
                }) + '\n';
            }
        }
        if (regexTemplates.nbCharConstant) {
            regexContent += substitute(regexTemplates.nbCharConstant, { 
                class: className, CLASS, padding, nbChars 
            }) + '\n';
        }
        
        // Generate range array
        const nbRanges = Math.floor(rangeValues.length / 2);
        if (nbRanges > 0) {
            const ranges = formatArrayValues(rangeValues);
            
            if (regexTemplates.rangeVar) {
                regexContent += substitute(regexTemplates.rangeVar, { 
                    class: className, ranges 
                }) + '\n';
            }
        }
        if (regexTemplates.nbRangeConstant) {
            regexContent += substitute(regexTemplates.nbRangeConstant, { 
                class: className, CLASS, padding, nbRanges 
            }) + '\n';
        }
    }
    
    // Generate GetCvec functions  
    for (const className of Object.keys(classes)) {
        const CLASS = className.toUpperCase();
        
        if (regexTemplates.procDef) {
            regexContent += substitute(regexTemplates.procDef, { 
                class: className, CLASS 
            }) + '\n';
        }
    }
    
    if (regexTemplates.footer) {
        regexContent += substitute(regexTemplates.footer, {}) + '\n';
    }
    
    writeFileSync(join(outroot, 'regc_ucd.c'), regexContent);
    
    console.log('Done generating files');
}

// Run main function
main();
