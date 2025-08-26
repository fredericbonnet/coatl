import ejs from "ejs";

export const header = ejs.compile(
  `/**
 * @file coatlUcdProperties.h
 *
 * This header file describes Unicode character properties and values.
 *
 * It is automatically generated from the Unicode Character Database (UCD) using
 * the file \`coatlUcd.tcl\`; Do not modify.
 */

#ifndef _COATL_UCDPROPERTIES
#define _COATL_UCDPROPERTIES
`
);

export const footer = ejs.compile(`#endif /* _COATL_UCDPROPERTIES */`);

export const ucdPropertiesGroupBegin = ejs.compile(
  `
/*
===========================================================================*//*!
\\weakgroup ucd Unicode Character Database
\\{*//*==========================================================================
*/

/***************************************************************************//*!
 * \\name UCD Properties
 *
 * Unicode Character Database (UCD) property types & values.
 ***************************************************************************\\{*/
`
);

export const propertiesEnum = ejs.compile(
  `/**
 * Unicode character properties.
 *
 * Names are automatically generated from the UCD file \`PropertyAliases.txt\`.
 */
typedef enum Coatl_UcdProperty {<%- values %>} Coatl_UcdProperty;

/**
 * Number of Unicode character properties.
 *
 * @see Coatl_UcdProperty
 */
#define COATL_UCD_NBPROPERTIES  <%- number %>
`
);

export const propertyAlias = ejs.compile(`'**<%- alias %>**'`);

export const propertiesEnumValue = ejs.compile(
  `
    /** <%- aliases %> */
    COATL_UCD_<%- PROPERTY %>=<%- number %>,
`
);

export const propertiesEnumAlias = ejs.compile(
  `        /** Alias for #COATL_UCD_<%- PROPERTY %> */
        COATL_UCD_<%- ALIAS %>=COATL_UCD_<%- PROPERTY %>,
`
);

export const propertyEnum = ejs.compile(
  `/**
 * Values for Unicode character property '**<%- property %>**'.
 *
 * Names are automatically generated from the UCD file 
 * \`PropertyValueAliases.txt\`.
 *
 * @see COATL_UCD_<%- PROPERTY %>
 */
typedef enum Coatl_Ucd_<%- Property %> {<%- values %>} Coatl_Ucd_<%- Property %>;

/**
 * Number of values for Unicode character property '*<%- property %>*'.
 *
 * @see Coatl_Ucd_<%- Property %>
 */
#define COATL_UCD_<%- PROPERTY %>_NBVALUES<%- padding %> <%- number %>
`
);

export const propertyValueAlias = ejs.compile(`'**<%- alias %>**'`);

export const propertyEnumValue = ejs.compile(
  `
    /** <%- aliases %> */ 
    COATL_UCD_<%- PROPERTY %>_<%- VALUE %>=<%- number %>,
`
);

export const propertyEnumAlias = ejs.compile(
  `        /** Alias for #COATL_UCD_<%- PROPERTY %>_<%- VALUE %> */
        COATL_UCD_<%- PROPERTY %>_<%- ALIAS %>=COATL_UCD_<%- PROPERTY %>_<%- VALUE %>,
`
);

export const ucdPropertiesGroupEnd = ejs.compile(
  `/* End of UCD Properties *//*!\\}*/

/* End of Unicode Character Database *//*!\\}*/
`
);
