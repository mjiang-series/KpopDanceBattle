const fs = require('fs');
const path = require('path');

// Read CSV file
const csvPath = path.join(__dirname, '../parameters/abilities.csv');
const csvContent = fs.readFileSync(csvPath, 'utf-8');

// Parse CSV
const lines = csvContent.trim().split('\n');
const headers = lines[0].split(',');

// Convert to JSON
const abilities = [];

for (let i = 1; i < lines.length; i++) {
  const values = [];
  let currentValue = '';
  let inQuotes = false;
  
  // Handle quoted fields with commas
  for (let char of lines[i]) {
    if (char === '"') {
      inQuotes = !inQuotes;
    } else if (char === ',' && !inQuotes) {
      values.push(currentValue);
      currentValue = '';
    } else {
      currentValue += char;
    }
  }
  values.push(currentValue); // Push last value
  
  const ability = {
    id: values[0],
    partnerId: values[1].toLowerCase(),
    rarity: parseInt(values[2].replace('★', '')),
    name: values[3],
    type: values[4].toLowerCase()
  };
  
  // Primary stat (flat properties, not nested)
  if (values[5]) {
    ability.primaryStat = values[5].toLowerCase().replace(/ /g, '_');
    ability.primaryStatMod = parseFloat(values[6]);
  }
  
  // Secondary stat (flat properties, not nested)
  if (values[7]) {
    ability.secondaryStat = values[7].toLowerCase().replace(/ /g, '_');
    ability.secondaryStatMod = parseFloat(values[8]);
  }
  
  // Ultimate-specific fields
  if (ability.type === 'ultimate') {
    ability.ultimateDescription = values[9];
    ability.partnerRole = values[10].toLowerCase();
    ability.playerRole = values[11].toLowerCase();
  }
  
  // Description
  ability.description = values[12];
  
  // Assets (trim to remove carriage returns and whitespace)
  ability.icon = values[13] ? values[13].trim() : '';
  ability.portrait = values[14] ? values[14].trim() : '';
  ability.cinematic = values[15] ? values[15].trim() : '';
  ability.audio = values[16] ? values[16].trim() : '';
  
  abilities.push(ability);
}

// Write JSON file with proper structure
const jsonPath = path.join(__dirname, '../src/data/abilities.json');
const output = {
  abilities: abilities
};
fs.writeFileSync(jsonPath, JSON.stringify(output, null, 2));

console.log(`✅ Converted ${abilities.length} abilities from CSV to JSON`);
console.log(`   Output: ${jsonPath}`);

