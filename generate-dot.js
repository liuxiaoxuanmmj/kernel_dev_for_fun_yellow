const fs = require('fs');
const path = require('path');

function parseSchema(schemaPath) {
  const schema = fs.readFileSync(schemaPath, 'utf8');
  const models = [];
  const modelRegex = /model\s+([\w_]+)\s*{([\s\S]*?)}/g;
  let match;
  
  while ((match = modelRegex.exec(schema)) !== null) {
    const modelName = match[1];
    const modelContent = match[2];
    
    const fields = [];
    const fieldRegex = /([\w_]+)\s+([\w_]+)(.*?)(?:@(.*?))?/g;
    let fieldMatch;
    
    while ((fieldMatch = fieldRegex.exec(modelContent)) !== null) {
      const fieldName = fieldMatch[1];
      const fieldType = fieldMatch[2];
      const fieldAttributes = fieldMatch[4] || '';
      
      fields.push({
        name: fieldName,
        type: fieldType,
        isId: fieldAttributes.includes('@id'),
        isRequired: !fieldAttributes.includes('?'),
        isList: fieldAttributes.includes('[]'),
        relationName: fieldAttributes.match(/@relation\(.*?name\s*=\s*["']([^"']+)["']/)?.[1],
        references: fieldAttributes.match(/@relation\(.*?references\s*=\s*\[([^\]]+)\]/)?.[1]
      });
    }
    
    models.push({
      name: modelName,
      fields: fields
    });
  }
  
  return models;
}

function generateDot(models) {
  let dotContent = 'digraph ERD {\n';
  dotContent += '  rankdir=TB;\n';
  dotContent += '  node [shape=record, style=filled, fillcolor=lightblue];\n\n';
  
  // 为每个模型创建节点
  models.forEach(model => {
    const fields = model.fields.map(field => {
      let fieldLabel = field.name;
      if (field.isId) fieldLabel += ' (PK)';
      if (field.isRequired) fieldLabel += ' !';
      fieldLabel += `: ${field.type}`;
      return fieldLabel;
    }).join(' | ');
    
    dotContent += `  "${model.name}" [label="{${model.name} | ${fields}}"];\n`;
  });
  
  dotContent += '\n';
  
  // 创建关系边
  models.forEach(model => {
    model.fields.forEach(field => {
      if (field.relationName) {
        const relationFrom = model.name;
        const relationTo = field.type;
        const relationLabel = field.name;
        
        // 确定关系类型
        let edgeStyle = '';
        if (field.isList) {
          // 一对多关系
          edgeStyle = '[arrowhead="crow", arrowtail="none"]';
        } else if (!field.isRequired) {
          // 零或一关系
          edgeStyle = '[arrowhead="crow", arrowtail="odot"]';
        } else {
          // 一对一关系
          edgeStyle = '[arrowhead="crow", arrowtail="none"]';
        }
        
        dotContent += `  "${relationFrom}" -> "${relationTo}" ${edgeStyle} [label="${relationLabel}"];\n`;
      }
    });
  });
  
  dotContent += '}\n';
  return dotContent;
}

function main() {
  const schemaPath = path.join(__dirname, 'prisma', 'schema.prisma');
  const models = parseSchema(schemaPath);
  const dotContent = generateDot(models);
  
  const dotPath = path.join(__dirname, 'prisma', 'erd.dot');
  fs.writeFileSync(dotPath, dotContent);
  
  console.log('成功生成dot文件：prisma/erd.dot');
  console.log('可以使用Graphviz工具将dot文件转换为图像：');
  console.log('dot -Tsvg prisma/erd.dot -o prisma/erd.svg');
}

main();
