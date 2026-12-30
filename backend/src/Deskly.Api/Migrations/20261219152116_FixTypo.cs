using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace Deskly.Api.Migrations
{
    /// <inheritdoc />
    public partial class FixTypo : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropForeignKey(
                name: "FK_Reservations_Resources_ResouceId",
                table: "Reservations");

            migrationBuilder.RenameColumn(
                name: "ResouceId",
                table: "Reservations",
                newName: "ResourceId");

            migrationBuilder.RenameIndex(
                name: "IX_Reservations_ResouceId_StartUtc_EndUtc",
                table: "Reservations",
                newName: "IX_Reservations_ResourceId_StartUtc_EndUtc");

            migrationBuilder.AddForeignKey(
                name: "FK_Reservations_Resources_ResourceId",
                table: "Reservations",
                column: "ResourceId",
                principalTable: "Resources",
                principalColumn: "Id",
                onDelete: ReferentialAction.Restrict);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropForeignKey(
                name: "FK_Reservations_Resources_ResourceId",
                table: "Reservations");

            migrationBuilder.RenameColumn(
                name: "ResourceId",
                table: "Reservations",
                newName: "ResouceId");

            migrationBuilder.RenameIndex(
                name: "IX_Reservations_ResourceId_StartUtc_EndUtc",
                table: "Reservations",
                newName: "IX_Reservations_ResouceId_StartUtc_EndUtc");

            migrationBuilder.AddForeignKey(
                name: "FK_Reservations_Resources_ResouceId",
                table: "Reservations",
                column: "ResouceId",
                principalTable: "Resources",
                principalColumn: "Id",
                onDelete: ReferentialAction.Restrict);
        }
    }
}
