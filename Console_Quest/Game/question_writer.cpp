// Build questions for SQC and read in CSV file 
#include <cmath>
#include <fstream>
#include <iostream>
#include <map>
#include <sstream>
#include <string>
#include <vector>

using namespace std;

// Map of console names to their respective generation numbers
const map<string, int> GENERATION = {
    {"Magnavox Odyssey", 1}, {"Coleco Telstar", 1},
    {"Atari 2600", 2}, {"Intellivision", 2}, {"ColecoVision", 2}, {"Atari 5200", 2},
    {"NES / Famicom", 3}, {"Sega Master System", 3}, {"Atari 7800", 3},
    {"TurboGrafx-16 / PC Engine", 4}, {"Sega Genesis / Mega Drive", 4}, {"Game Boy (incl. Color)", 4},
    {"Sega Game Gear", 4}, {"SNES / Super Famicom", 4},
    {"PlayStation", 5}, {"Sega Saturn", 5}, {"Nintendo 64", 5},
    {"Dreamcast", 6}, {"PlayStation 2", 6}, {"GameCube", 6}, {"Xbox", 6}, {"Game Boy Advance", 6},
    {"Nintendo DS", 7}, {"PSP", 7}, {"Xbox 360", 7}, {"PlayStation 3", 7}, {"Wii", 7},
    {"Nintendo 3DS", 8}, {"PS Vita", 8}, {"Wii U", 8}, {"PlayStation 4", 8},
    {"Xbox One", 8}, {"Nintendo Switch", 8},
    {"PlayStation 5", 9}, {"Xbox Series X|S", 9}, {"Nintendo Switch 2", 9},
};

// Struct to hold each console and its generation along with the console stats 
struct Console {
    string name;
    int generation;
    double units = NAN; 
    double price = NAN;
    double cpu = NAN;
    double ram = NAN;
};

// Read in the CSV file and split data into rows and cells 
vector<vector<string>> read_csv(const string& filename)
{
    ifstream file(filename);
    if (!file.is_open()) 
    {
        cerr << "Error opening file: " << filename << endl;
        exit(1);
    }
    stringstream buffer;
    buffer << file.rdbuf();
    string text = buffer.str();

    vector<vector<string>> rows;
    vector<string> row;
    string cell;
    // Read each character in the text and parse it into cells and rows
    // Handle cells with quotaions 
    bool inQuotes = false;
    for (size_t i = 0; i < text.size(); i++) 
    {
        char ch = text[i];
        if (inQuotes) {
            if (ch == '"' && i + 1 < text.size() && text[i + 1] == '"') { cell += '"'; i++; }  
            else if (ch == '"') inQuotes = false;
            else cell += ch;
        } else if (ch == '"') {
            inQuotes = true;
        } else if (ch == ',') {
            row.push_back(cell); cell.clear();
        } else if (ch == '\n') {
            row.push_back(cell); cell.clear();
            rows.push_back(row); row.clear();
        } else if (ch != '\r') {
            cell += ch;
        }
    }
    if (!cell.empty() || !row.empty()) { row.push_back(cell); rows.push_back(row); }
    return rows;
}

// Convert price strings into numbers 
double toNum(string s) 
{
    string cleaned;
    for (char ch : s)
        if (ch != '$' && ch != ',' && ch != ' ') cleaned += ch;
    if (cleaned.empty()) return NAN;
    try {
        return stod(cleaned);
    } catch (...) {
        return NAN;
    }
}

// Create Questions for each stage 
// Four types 
struct QuestionType { string field, text; };
const vector<QuestionType> QUESTION_TYPES = 
{
    {"units", "Which console sold more units?"},
    {"price", "Which console cost more at launch?"},
    {"cpu", "Which console had the faster CPU?"},
    {"ram", "Which console had more RAM?"},
};

// Get value console for answer based on the field type
double get_value(const Console& c, const string& field) 
{
    if (field == "units") return c.units;
    if (field == "price") return c.price;
    if (field == "cpu") return c.cpu;
    return c.ram;
}

// Format answer explanations for each question
// Move numbers to two decimal places and remove trailing zeros
string decimal_num(double value) 
{
    ostringstream s;
    s.precision(2);
    s << fixed << value;
    string text = s.str();
    while (text.back() == '0') text.pop_back();
    if (text.back() == '.') text.pop_back();
    return text;
}
// Format numbers with units for each question type
string with_unit(double v, const string& field) 
{
    if (field == "units") return decimal_num(v) + " million";
    if (field == "price") return "$" + decimal_num(v);
    if (field == "cpu") return decimal_num(v) + " MHz";
    if (v < 1) return decimal_num(v * 1024) + " KB";   // RAM is stored in MB
    return decimal_num(v) + " MB";
} 
// Format strings for JSON file output
string jsonText(const string& s) 
{
    return "\"" + s + "\"";
}

// Main function to read CSV, create questions, and output to questions.json
int main() {
    vector<vector<string>> rows = read_csv("console_data.csv");

    // Find each column since each column is a differnt data category 
    map<string, int> col;
    for (int i = 0; i < (int)rows[0].size(); i++) col[rows[0][i]] = i;
    // Store each console and its stats in a vector of Console structs
    vector<Console> consoles;
    for (size_t r = 1; r < rows.size(); r++) {
        vector<string>& row = rows[r];
        if (row.size() < rows[0].size()) continue;          
        Console c;
        c.name = row[col["Console"]];
        if (GENERATION.count(c.name) == 0) {
            cerr << "No generation for: " << c.name << "\n";
            continue;
        }
        c.generation = GENERATION.at(c.name);
        c.units = toNum(row[col["Units sold (millions)"]]);
        c.price = toNum(row[col["Unit price (US$)"]]);
        c.cpu = toNum(row[col["CPU (MHz)"]]);
        c.ram = toNum(row[col["RAM (MB)"]]);
        consoles.push_back(c);
    }

    // Write questions to a JSON file
    // 3 questions per generation page 
        ofstream out("questions.json");
    out << "{\n";
    for (int gen = 1; gen <= 9; gen++) 
    {
        out << "  \"" << gen << "\": [";
        int made = 0;
        for (const QuestionType& type : QUESTION_TYPES)
         {
            if (made == 3) break;                            

            // Find the highest and lowest console in this era that have this value
            const Console* high = nullptr;
            const Console* low = nullptr;
            for (const Console& c : consoles) 
            {
                double v = get_value(c, type.field);
                if (c.generation != gen || isnan(v)) continue;
                if (high == nullptr || v > get_value(*high, type.field)) high = &c;
                if (low == nullptr || v < get_value(*low, type.field)) low = &c;
            }
            if (high == nullptr || get_value(*high, type.field) == get_value(*low, type.field)) continue;

            // Swap the order every other question, so the answer does come first everytime 
            bool highestFirst = made % 2 == 0;
            string first = highestFirst ? high->name : low->name;
            string second = highestFirst ? low->name : high->name;
            string explaination = high->name + ": " + with_unit(get_value(*high, type.field), type.field) +
                             " vs " + low->name + ": " + with_unit(get_value(*low, type.field), type.field) + ".";

            if (made > 0) out << ",";
            out << "\n    {\"text\": " << jsonText(type.text)
                << ", \"options\": [" << jsonText(first) << ", " << jsonText(second) << "]"
                << ", \"answer\": " << (highestFirst ? 0 : 1)
                << ", \"explaination\": " << jsonText(explaination) << "}";
            made++;
        }
        out << "\n  ]" << (gen < 9 ? "," : "") << "\n";
    }
    out << "}\n";

    cout << "Read " << consoles.size() << " consoles. Wrote questions.json\n";
    return 0;
}

