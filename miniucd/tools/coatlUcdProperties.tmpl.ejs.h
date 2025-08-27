/**
 * @file coatlUcdProperties.h
 *
 * This header file describes Unicode character properties and values.
 *
 * It is automatically generated from the Unicode Character Database (UCD) using
 * the file `coatlUcd.tcl`; Do not modify.
 */

#ifndef _COATL_UCDPROPERTIES
#define _COATL_UCDPROPERTIES


/*
===========================================================================*//*!
\weakgroup ucd Unicode Character Database
\{*//*==========================================================================
*/

/***************************************************************************//*!
 * \name UCD Properties
 *
 * Unicode Character Database (UCD) property types & values.
 ***************************************************************************\{*/

/**
 * Unicode character properties.
 *
 * Names are automatically generated from the UCD file `PropertyAliases.txt`.
 */
typedef enum Coatl_UcdProperty {<%
  let number = 0;
  for (const [property, info] of Object.entries(properties)) {
    if (info.type === "deprecated") continue;

    number++;
    const PROPERTY = property.toUpperCase();
    const aliases = propertyAliases[property];
%>
    /** <%- aliases.map(alias => `'**${alias}**'`).join(", ") %> */
    COATL_UCD_<%- PROPERTY %>=<%- number %>,
<%
    const ALIASES = [];
    for (const alias of aliases) {
      const ALIAS = alias.toUpperCase();
      if (ALIASES.includes(ALIAS)) continue;
      ALIASES.push(ALIAS);
      if (ALIAS === PROPERTY) continue;
%>        /** Alias for #COATL_UCD_<%- PROPERTY %> */
        COATL_UCD_<%- ALIAS %>=COATL_UCD_<%- PROPERTY %>,
<%
    }
  }
%>} Coatl_UcdProperty;

/**
 * Number of Unicode character properties.
 *
 * @see Coatl_UcdProperty
 */
#define COATL_UCD_NBPROPERTIES  <%- number %>

<%
  function capitalize(str) {
    return str.charAt(0).toUpperCase() + str.slice(1);
  }
  for (const [property, info] of Object.entries(properties)) {
    if (info.type !== "enum" || !info.values) continue;

    const Property = capitalize(property);
    const PROPERTY = property.toUpperCase();
    const padding = " ".repeat(Math.max(0, 9 - property.length));
%>/**
 * Values for Unicode character property '**<%- property %>**'.
 *
 * Names are automatically generated from the UCD file 
 * `PropertyValueAliases.txt`.
 *
 * @see COATL_UCD_<%- PROPERTY %>
 */
typedef enum Coatl_Ucd_<%- Property %> {<%
    let number = 0;
    for (const valueAliases of info.values) {
      number++;

      const aliases = [];
      const ALIASES = [];

      for (const alias of valueAliases) {
        const ALIAS = alias.toUpperCase().replace(/[.\-]/g, "_");

        // Deduplicate both aliases and ALIASES arrays
        if (!aliases.includes(alias)) {
          aliases.push(alias);
        }
        if (!ALIASES.includes(ALIAS)) {
          ALIASES.push(ALIAS);
        }
      }
      
      const VALUE = ALIASES[0] || "";
%>
    /** <%- aliases.map(alias => `'**${alias}**'`).join(", ") %> */ 
    COATL_UCD_<%- PROPERTY %>_<%- VALUE %>=<%- number %>,
<%
      for (const ALIAS of ALIASES) {
        if (ALIAS === VALUE) continue;
%>        /** Alias for #COATL_UCD_<%- PROPERTY %>_<%- VALUE %> */
        COATL_UCD_<%- PROPERTY %>_<%- ALIAS %>=COATL_UCD_<%- PROPERTY %>_<%- VALUE %>,
<%
      }
    }
%>} Coatl_Ucd_<%- Property %>;

/**
 * Number of values for Unicode character property '*<%- property %>*'.
 *
 * @see Coatl_Ucd_<%- Property %>
 */
#define COATL_UCD_<%- PROPERTY %>_NBVALUES<%- padding %> <%- number %>

<%
  }
%>/* End of UCD Properties *//*!\}*/

/* End of Unicode Character Database *//*!\}*/

#endif /* _COATL_UCDPROPERTIES */
