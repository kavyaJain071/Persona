import { useEffect, useState } from "react";
import RoleCard from "./RoleCard";

function RoleGrid({ embedded=false }) {

    const [roles, setRoles] = useState([]);

    useEffect(() => {

        fetch("http://localhost:5000/roles")
            .then((res) => res.json())
            .then((data) => setRoles(data));

    }, []);

    return (
        <div
            className={
                embedded
                    ? ""
                    : "min-h-screen bg-[#f5f5f4] px-6 py-24"
            }
        >

            {/* Header */}
            {!embedded && (
                <div className="max-w-7xl mx-auto mb-14">

                    <h1 className="text-4xl font-semibold tracking-tight text-neutral-800">
                        Choose Your Role
                    </h1>

                    <p className="text-neutral-500 mt-3 text-lg">
                        Practice with AI-generated interview questions tailored
                        to your skill level and domain.
                    </p>

                </div>
            )}


            {/* Grid */}
            <div className="max-w-7xl mx-auto">

                <div
                    className="
                        grid
                        grid-cols-1
                        md:grid-cols-2
                        xl:grid-cols-3
                        gap-8
                    "
                >
                    {roles.map((role) => (
                        <RoleCard
                            key={role.id}
                            role={role}
                        />
                    ))}
                </div>

            </div>

        </div>
    );
}

export default RoleGrid;